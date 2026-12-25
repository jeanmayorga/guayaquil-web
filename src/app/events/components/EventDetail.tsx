import { eventPath, domain } from "@/lib/urls";
import { NearFood } from "../components/NearFood";
import { Report } from "../components/Report";
import { SavePlan } from "../components/SavePlan";
import { venue } from "../discover";
import { slugify } from "@/lib/utils";
import { calendarUrl, clubFor, isMatch, stadiumFor } from "../../futbol/clubs";
import { PhotoCredit } from "../../futbol/Fixtures";
import { Directions } from "../[slug]/Directions";
import {
  destinations,
  isFree,
  practicalRows,
  suggestions,
} from "../[slug]/details";
import { reportUrl } from "@/lib/contact";
import { getEvent } from "@/app/events/services";
import { Container } from "@/components/container";

import { JsonLd } from "@/components/json-ld";
import { ArrowRight, ArrowUpRight, Landmark, MapPin, Info } from "lucide-react";
import { Metadata } from "next";

import { notFound } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import { saleLabel } from "../sales";
import {
  eventDescription,
  eventSchema,
  organizerName,
  performers,
} from "../event-seo";
import {
  BackLink,
  EventTicketBanner,
  RouteLink,
  PlanActions,
} from "../components/PlanActions";
import { ticketTimes } from "@/lib/tickets/catalog";

import { sessionLabel, sessions } from "../sessions";
import { TZDate } from "@date-fns/tz";
import { localNow, visibleUntil, zone, eventDate } from "../calendar";
import Link from "next/link";

import { Cards } from "../components/EventItem";
import { Gallery } from "../components/Gallery";
import { Poster } from "../components/Poster";
import { CountdownText } from "../components/CountdownText";
import {
  classify,
  categories,
  priceLabel,
  providers,
  heading,
  locationOf,
} from "../discover";
import { upcomingCards, organizerIndex } from "../listing";
import { cardData } from "../actions";

export async function eventMetadata(lookup: string): Promise<Metadata> {
  const { event } = await getEvent(lookup, true);
  if (!event) notFound();
  const slug = event.slug;
  const description = eventDescription(event).slice(0, 200);
  const url = domain + eventPath(event);

  return {
    title: isMatch(slug) ? event.name + " · Horario y entradas" : event.name,
    applicationName: "Guayaquil",
    description,
    keywords: [
      event?.name,
      event.location_name,
      "eventos Guayaquil",
      ...(isMatch(slug)
        ? ["LigaPro", "fútbol en Guayaquil", "entradas"]
        : ["shows Guayaquil", "conciertos Guayaquil", "teatro Guayaquil"]),
    ],
    authors: [{ name: "Jean Paul Mayorga", url: "https://jeanmayorga.com" }],
    alternates: { canonical: eventPath(event) },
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

export async function EventDetail({
  lookup,
  legacy = false,
}: {
  lookup: string;
  legacy?: boolean;
}) {
  const { event, alternatives } = await getEvent(lookup, !legacy);
  if (!event) notFound();
  const slug = event.slug;
  const now = localNow();
  const times = sessions(event);
  const upcomingTimes = times.filter((t) => t >= now);
  const startAt = upcomingTimes[0] || event.start_at;
  const stadium = stadiumFor(event.location_name || "");
  const football = isMatch(slug);
  const [home] = event.name.split(" vs. ");
  const host = football ? clubFor(home) : undefined;
  const announcement =
    football && event.url.startsWith("https://www.barcelonasc.com.ec/");
  const municipal = event.slug.startsWith("municipio-");
  const race = event.slug.startsWith("running-");
  const details = practicalRows(event);
  const free = isFree(event);
  const endAt = event.end_at;
  const status = saleLabel(event.sale_status);
  const postponed = event.sale_status === "postponed";
  const started = football && !postponed && startAt <= now;
  const ended = !postponed && (started || visibleUntil(event) < now);
  const card = cardData(event);
  const sellTimes = ended ? [] : ticketTimes(card, now);
  const canBuy = !status && !ended && Boolean(event.url);
  const hasCharges = event.tickets?.some((t) => t.charges);
  const multiDay =
    !times.length &&
    (startAt || "").slice(0, 10) !== (endAt || "").slice(0, 10);

  const url = domain + eventPath(event);
  const eventLd = eventSchema(event, now);
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Eventos",
        item: domain + "/eventos",
      },
      { "@type": "ListItem", position: 2, name: event.name, item: url },
    ],
  };

  const topics = classify(event.name, event.slug, event.category);
  const organizer = eventLd.organizer?.name || organizerName(event);
  const [cards, organizers] = await Promise.all([
    upcomingCards(now),
    organizer ? organizerIndex() : {},
  ]);
  const { related, sameOrganizer, weekend } = suggestions(
    card,
    cards,
    now,
    organizer,
    organizers,
  );
  const places = destinations(card, cards);
  const provider = providers[event.slug.split("-")[0]] || "Organizador";
  const ticketAction = () => {
    if (football) {
      if (postponed || event.url === calendarUrl)
        return "Ver calendario de LigaPro";
      if (announcement) return "Ver venta y precios del club";
      if (event.sale_status === "available") return "Comprar entradas";
      return "Consultar entradas en " + (host?.team ?? "el club");
    }
    if (postponed) return "Ver comunicado";
    if (event.organizer)
      return free ? "Ver detalles de acceso" : "Ver sitio de entradas";
    if (municipal) return "Ver programa municipal";
    if (race) return "Consultar inscripción";
    if (free) return "Ver detalles de acceso";
    if (event.sale_status === "exchange") return "Consultar canje";
    return event.tickets?.length
      ? "Comprar entradas"
      : "Consultar en " + provider;
  };
  const attrs = {
    "data-provider": host?.team ?? provider,
    "data-event": event.slug,
    href: event.url,
    target: "_blank",
    rel: "noopener noreferrer",
  };
  const sourceLink = event.url && !ended && event.sale_status !== "sold_out";
  const showTickets =
    canBuy &&
    (!free ||
      times.length ||
      event.tickets?.some((t) => t.description && t.description !== "."));
  const price = ended
    ? started && visibleUntil(event) >= now
      ? "Ya pasó la hora de inicio"
      : "Evento finalizado"
    : times.length && !status
      ? "Entradas por función"
      : free
        ? "Entrada libre"
        : priceLabel(event);
  const date = postponed ? (
    <div>
      <p>Nueva fecha por confirmar</p>
      <p className="text-sm text-muted-foreground">
        Fecha original ·{" "}
        {format(eventDate(event.start_at), "d MMM yyyy, HH:mm", {
          locale: es,
        })}
      </p>
    </div>
  ) : times.length ? (
    <p>
      {ended
        ? "Funciones finalizadas"
        : upcomingTimes.length + " funciones · Hora de Ecuador"}
    </p>
  ) : (
    <div>
      <time
        className="block text-sm font-bold sm:text-base"
        dateTime={startAt + "-05:00"}
      >
        <span className="block first-letter:uppercase min-[480px]:hidden md:max-lg:block">
          {format(eventDate(startAt), "EEEE d MMM yyyy", { locale: es })}
        </span>
        <span className="hidden first-letter:uppercase min-[480px]:block md:max-lg:hidden">
          {format(eventDate(startAt), "EEEE d 'de' MMMM 'de' yyyy", {
            locale: es,
          })}
        </span>
      </time>
      <p className="sea text-sm font-bold">
        {format(eventDate(startAt), "HH:mm")}
        {event.organizer &&
          !multiDay &&
          startAt !== endAt &&
          " – " + format(eventDate(endAt), "HH:mm")}
        {multiDay &&
          " · Hasta el " +
            format(
              eventDate(endAt),
              event.organizer ? "d 'de' MMMM, HH:mm" : "d 'de' MMMM",
              { locale: es },
            )}
      </p>
    </div>
  );
  const map = places.length ? <Directions key={slug} places={places} /> : null;
  return (
    <>
      <JsonLd data={eventLd} />
      <JsonLd data={breadcrumbLd} />
      <Container className="pt-1 sm:pt-3">
        <BackLink slug={slug} />
        <div className="grid min-w-0 gap-5 md:grid-cols-[1.05fr_1fr] md:gap-7 lg:gap-10 xl:gap-12">
          {event.gallery?.length ? (
            <Gallery
              name={event.name}
              images={[event.cover_image, ...event.gallery]}
            />
          ) : (
            <div className="flex min-w-0 flex-col">
              <div className="relative isolate aspect-video overflow-hidden rounded-[20px] bg-[#0b303c] md:aspect-auto md:min-h-[320px] md:flex-1">
                <Poster
                  src={event.cover_image}
                  alt={football && stadium ? stadium.stadium : event.name}
                  detail
                />
              </div>
              {football && stadium && <PhotoCredit club={stadium} />}
            </div>
          )}
          <div className="google-auto-adsense-exclude min-w-0 self-center [overflow-wrap:anywhere]">
            <div className="sea flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[13px] font-bold sm:text-sm">
              <span
                className={
                  "mr-1 rounded-full px-3 py-1.5 text-xs font-extrabold sm:text-sm " +
                  (ended || status
                    ? "bg-muted text-foreground"
                    : "bg-secondary")
                }
              >
                {price}
              </span>
              {topics.map((k, i) => (
                <Link
                  key={k}
                  href={"/eventos?categoria=" + k}
                  className="hover:underline"
                >
                  {i > 0 && (
                    <span aria-hidden className="mr-2.5">
                      ·
                    </span>
                  )}
                  {categories[k]}
                </Link>
              ))}
              {football && (
                <Link href="/futbol" className="hover:underline">
                  · Fútbol LigaPro
                </Link>
              )}
            </div>
            <h1 className="mb-2 mt-3 text-balance text-[clamp(1.75rem,7.3vw,2.5rem)] font-extrabold leading-[1.08] tracking-[-0.04em] md:mb-3 md:mt-4 md:text-[clamp(1.85rem,3.8vw,3.1rem)]">
              {heading(event.name)}
            </h1>
            <PlanActions
              key={slug}
              event={card}
              now={now}
              ended={ended}
              date={date}
              locationRow={
                places.length > 0 && (
                  <div className="flex items-center gap-2.5 border-t py-3 sm:gap-3.5">
                    <span className="sea grid size-10 shrink-0 place-items-center rounded-xl bg-secondary max-[360px]:hidden">
                      <MapPin size={20} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-bold sm:text-base">{venue(card)}</p>
                      <p className="text-muted-foreground">
                        {locationOf(card)}
                      </p>
                    </div>
                    <a
                      className="link-more min-h-11 shrink-0 gap-1 text-[13px] sm:text-sm"
                      href="#mapa"
                    >
                      Cómo llegar{" "}
                      <ArrowRight size={15} className="rotate-90" aria-hidden />
                    </a>
                  </div>
                )
              }
              primary={
                sourceLink &&
                !free && (
                  <a
                    {...attrs}
                    className="pill min-h-12 min-w-[10rem] flex-1 px-2.5 text-center max-[360px]:text-[13px]"
                  >
                    {ticketAction()}{" "}
                    <ArrowUpRight size={17} aria-hidden className="shrink-0" />
                  </a>
                )
              }
            >
              {!ended &&
                !times.length &&
                startAt !== endAt &&
                !postponed &&
                +eventDate(startAt) - Date.now() < 86400000 && (
                  <CountdownText startAt={startAt} endAt={endAt} />
                )}
              {!ended && event.sale_status === "sold_out" && (
                <p className="text-sm">
                  Entradas agotadas en la boletería oficial.
                </p>
              )}
              {!ended &&
                !free &&
                event.sale_status === "unknown" &&
                !municipal && (
                  <p className="text-sm text-muted-foreground">
                    {football
                      ? "Consulta los precios y la disponibilidad con el club local."
                      : "Disponibilidad por confirmar con " + provider + "."}
                  </p>
                )}
              {canBuy && event.tickets?.some((t) => t.note) && (
                <p className="text-sm text-muted-foreground">
                  La fuente publica valores o condiciones diferentes. Confirma
                  el total antes de pagar.
                </p>
              )}
              {hasCharges && canBuy && (
                <p className="text-sm text-muted-foreground">
                  Confirma el total con cargos en {provider}.
                </p>
              )}
            </PlanActions>
            {!ended &&
              alternatives.map(
                (other) =>
                  other.url &&
                  !saleLabel(other.sale_status) && (
                    <a
                      key={other.slug}
                      data-provider={
                        providers[other.slug.split("-")[0]] || "otra"
                      }
                      data-event={other.slug}
                      className="link-more mt-3"
                      target="_blank"
                      rel="noopener noreferrer"
                      href={other.url}
                    >
                      Ver entradas en{" "}
                      {providers[other.slug.split("-")[0]] || "otra boletería"}{" "}
                      ↗
                    </a>
                  ),
              )}
            {announcement && host && !ended && !status && (
              <a {...attrs} href={host.ticketUrl} className="link-more mt-3">
                {host.ticketLabel} <ArrowRight size={16} />
              </a>
            )}
            {stadium && (
              <Link href={"/futbol/" + stadium.slug} className="link-more mt-3">
                Guía del estadio y próximos eventos <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
        <div className="mt-7 grid min-w-0 items-start gap-6 md:mt-10 md:grid-cols-[1.05fr_1fr] md:gap-7 lg:gap-10 xl:gap-12">
          <div className="min-w-0 space-y-7">
            <section>
              <h2 className="mb-3 text-2xl md:text-[1.7rem]">
                {football ? "Sobre el partido" : "Sobre el evento"}
              </h2>
              {event.description?.replace(/<[^>]+>/g, "").trim() ? (
                <div
                  className={
                    "break-words leading-relaxed [&_ul]:list-inside [&_ul]:list-disc text-muted-foreground [&_p:not(:last-child)]:mb-3 " +
                    (event.organizer ? "whitespace-pre-line" : "")
                  }
                  dangerouslySetInnerHTML={{ __html: event.description }}
                />
              ) : (
                <p className="break-words leading-relaxed text-muted-foreground">
                  {eventLd.description}
                </p>
              )}
              {football && (
                <a
                  className="link-more"
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Horario oficial de LigaPro <ArrowRight size={16} />
                </a>
              )}
              {eventLd.performer && (
                <p className="mt-3 break-words">
                  <strong>En escena</strong> ·{" "}
                  {eventLd.performer.map((p) => p.name).join(", ")}
                </p>
              )}
            </section>
            {showTickets && event.tickets && event.tickets.length > 0 && (
              <section className="google-auto-adsense-exclude min-w-0 [overflow-wrap:anywhere]">
                <h2 className="mb-3 text-2xl">Entradas</h2>
                {hasCharges && (
                  <p className="mb-4 text-sm text-muted-foreground">
                    Los precios base y los cargos se muestran por separado.
                    Confirma el total en {provider}.
                  </p>
                )}
                <div className="space-y-2">
                  {(times.length ? upcomingTimes : [""]).map((time) => (
                    <div key={time} className="space-y-2">
                      {time && (
                        <h3 className="pt-4 text-lg first-letter:uppercase">
                          {sessionLabel(time)}
                        </h3>
                      )}
                      {event
                        .tickets!.filter((t) => !time || t.session === time)
                        .sort((a, b) => a.price - b.price)
                        .map((ticket, index) => {
                          const content = (
                            <>
                              <span className="min-w-0 flex-1 break-words">
                                <b>
                                  {ticket.name || ticket.title || "Entrada"}
                                </b>
                                {ticket.restricted && (
                                  <small className="sea block font-bold">
                                    Tarifa con requisitos · {ticket.title}
                                  </small>
                                )}
                                {ticket.note && (
                                  <small className="block text-muted-foreground">
                                    {ticket.note}
                                  </small>
                                )}
                                {ticket.description &&
                                  ticket.description !== "." && (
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
                              <ArrowRight
                                className="sea hidden sm:block"
                                size={18}
                              />
                            </a>
                          );
                        })}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {!event.description && !(canBuy && event.tickets?.length) && (
              <Link href="/planes/lugares" className="link-more">
                Explorar otras funciones por escenario <ArrowRight size={17} />
              </Link>
            )}
            {sellTimes.length > 0 && (
              <EventTicketBanner
                slug={event.slug}
                times={sellTimes}
                now={now}
              />
            )}
          </div>
          <div className="min-w-0 space-y-7">
            <div className="flex items-start gap-3 border-t pt-5 md:border-l md:border-t-0 md:pl-7 md:pt-0">
              <span className="sea grid size-12 shrink-0 place-items-center rounded-full border bg-card">
                <Landmark size={22} aria-hidden />
              </span>
              <div className="min-w-0 break-words">
                <p className="text-sm text-muted-foreground">
                  {organizer ? "Organiza" : "Fuente"}
                </p>
                <p className="text-base font-bold sm:text-lg">
                  {eventLd.organizer?.url ? (
                    <a
                      className="underline underline-offset-4"
                      href={eventLd.organizer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {organizer}
                    </a>
                  ) : (
                    organizer || provider
                  )}
                </p>
                {sourceLink && free && (
                  <a {...attrs} className="link-more mt-2 text-sm">
                    {ticketAction()} <ArrowUpRight size={16} aria-hidden />
                  </a>
                )}
              </div>
            </div>
            {details.length > 0 && (
              <section className="paper p-5">
                <h2 className="mb-4 text-2xl">Antes de ir</h2>
                <dl className="space-y-3 text-sm">
                  {details.map(([key, value]) => (
                    <div
                      key={key}
                      className="flex flex-wrap justify-between gap-2 border-b pb-2 last:border-0 last:pb-0"
                    >
                      <dt className="font-bold">{key}</dt>
                      <dd className="break-words text-muted-foreground">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {!free && map}
            {!ended && (
              <section className="paper p-5">
                <h2 className="text-xl">Completa tu salida</h2>
                <div className="mt-4 flex flex-wrap gap-3">
                  {!postponed && <RouteLink event={card} now={now} />}
                  <Link className="chip" href="/comer">
                    Dónde comer
                  </Link>
                </div>
                {!postponed && (
                  <NearFood card={card} start={startAt} now={now} />
                )}
                <h3 className="mt-5 text-lg">Seguir en Mis planes</h3>
                {[
                  ...new Set([
                    venue(card),
                    organizerName(event),
                    ...(performers.get(event.slug) || []).map((p) => p.name),
                  ]),
                ].map(
                  (n) =>
                    n && (
                      <div
                        key={n}
                        className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        {n}
                        <SavePlan
                          team
                          name={n}
                          slug={"seguir-" + slugify(n).slice(0, 200)}
                        />
                      </div>
                    ),
                )}
              </section>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t py-4 text-[13px] text-muted-foreground">
          <p className="flex items-center gap-2">
            <Info size={15} className="shrink-0" aria-hidden />
            {event.organizer
              ? "Actualizado por el organizador"
              : "Fuente consultada" +
                (organizer === provider ? "" : " · " + provider)}
            {" · "}
            {format(new TZDate(event.last_updated, zone), "d MMM yyyy, HH:mm", {
              locale: es,
            })}{" "}
            (Ecuador)
          </p>
          <Report target={event.slug} />
          <a
            className="link-more text-[13px]"
            href={reportUrl(event.name, url)}
          >
            Reportar por correo <ArrowUpRight size={15} />
          </a>
        </div>
        {free && map && <div className="mt-4">{map}</div>}
        {!!related.length && (
          <section className="mt-12">
            <h2 className="section-title mb-6">
              {weekend
                ? "Planes similares este fin de semana"
                : "También te puede interesar"}
            </h2>
            <Cards now={now} rows={related} initialPosters={0} />
          </section>
        )}
        {!!sameOrganizer.length && (
          <section className="mt-12">
            <h2 className="section-title mb-6 break-words">
              Más eventos de {organizer}
            </h2>
            <Cards now={now} rows={sameOrganizer} initialPosters={0} />
          </section>
        )}
      </Container>
    </>
  );
}
