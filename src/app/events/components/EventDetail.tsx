import { eventPath, domain } from "@/lib/urls";
import { NearFood } from "../components/NearFood";
import { Report } from "../components/Report";
import { SavePlan } from "../components/SavePlan";
import { venue } from "../discover";
import { slugify } from "@/lib/utils";
import { calendarUrl, clubFor, isMatch, stadiumFor } from "../../futbol/clubs";
import { PhotoCredit } from "../../futbol/Fixtures";
import { NearViewport } from "../components/NearViewport";
import { reportUrl } from "@/lib/contact";
import { getEvent } from "@/app/events/services";
import { Container } from "@/components/container";

import { JsonLd } from "@/components/json-ld";
import { ArrowRight, CalendarIcon, MapPin } from "lucide-react";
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
import { practicalLine, practical } from "../editorial";
import { sessionLabel, sessions } from "../sessions";
import { TZDate } from "@date-fns/tz";
import { localNow, visibleUntil, zone, eventDate } from "../calendar";
import Link from "next/link";

import { Cards } from "../components/EventItem";
import { Gallery } from "../components/Gallery";
import { Poster } from "../components/Poster";
import { CountdownText } from "../components/CountdownText";
import { classify, categories, priceLabel, providers } from "../discover";
import { upcomingCards } from "../listing";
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
  const info = practical[slug] || {};
  const stadium = stadiumFor(event.location_name || "");
  const football = isMatch(slug);
  const [home] = event.name.split(" vs. ");
  const host = football ? clubFor(home) : undefined;
  const announcement =
    football && event.url.startsWith("https://www.barcelonasc.com.ec/");
  const municipal = event.slug.startsWith("municipio-");
  const race = event.slug.startsWith("running-");
  const duration = Math.round(
    (+eventDate(event.end_at) - +eventDate(event.start_at)) / 60000,
  );
  const durationLabel =
    duration > 0 && !times.length && duration < 24 * 60
      ? (duration >= 60 ? Math.floor(duration / 60) + " h " : "") +
        (duration % 60 ? (duration % 60) + " min" : "")
      : null;
  const facts = [event.description, event.information].join("\n");
  const age =
    info.age ||
    practicalLine(
      facts,
      /niños a partir de|edad mínima|mayores de \d|evento \+18/i,
    );
  const access =
    info.access ||
    practicalLine(facts, /accesibilidad|silla(s)? de ruedas|acceso adaptado/i);
  const parking =
    info.parking || practicalLine(facts, /parqueo|estacionamiento/i);
  const published = (value: string | undefined) =>
    value || "Sin información publicada";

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
  const organizer = eventLd.organizer?.name || organizerName(event);
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Eventos",
        item: "https://www.guayaquil.app/eventos",
      },
      { "@type": "ListItem", position: 2, name: event.name, item: url },
    ],
  };

  const topics = classify(event.name, event.slug, event.category);
  const related = (await upcomingCards(now))
    .filter(
      (e) =>
        e.id !== event.id &&
        eventPath(e) !== eventPath(event) &&
        e.sale_status !== "postponed" &&
        e.sale_status !== "sold_out",
    )
    .sort((a, b) => {
      const score = (e: typeof a) =>
        Number(
          classify(e.name, e.slug, e.category).some((k) => topics.includes(k)),
        );
      return score(b) - score(a);
    })
    .slice(0, 4);
  const provider = providers[event.slug.split("-")[0]] || "Organizador";
  const ticketAction = () => {
    if (football) {
      if (postponed || event.url === calendarUrl)
        return "Ver calendario de LigaPro";
      if (announcement) return "Ver venta y precios del club";
      if (event.sale_status === "available") return "Comprar entradas";
      return "Consultar entradas en " + (host?.team ?? "el club");
    }
    if (event.organizer) return "Ver sitio de entradas";
    if (municipal) return "Ver programa municipal";
    if (race) return "Consultar inscripción";
    if (postponed) return "Ver comunicado";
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
  const address = encodeURIComponent(event.location_name);
  return (
    <>
      <JsonLd data={eventLd} />
      <JsonLd data={breadcrumbLd} />
      <Container>
        <BackLink slug={slug} />
        <div className="grid gap-6 lg:grid-cols-[1.12fr_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-12">
          {event.gallery?.length ? (
            <Gallery
              name={event.name}
              images={[event.cover_image, ...event.gallery]}
            />
          ) : (
            <div>
              <div className="relative isolate aspect-video self-start overflow-hidden rounded-3xl bg-[#0b303c]">
                <Poster
                  src={event.cover_image}
                  alt={football && stadium ? stadium.stadium : event.name}
                  detail
                />
              </div>
              {football && stadium && <PhotoCredit club={stadium} />}
            </div>
          )}
          <section className="google-auto-adsense-exclude min-w-0 [overflow-wrap:anywhere] lg:row-span-2">
            <div className="eyebrow mb-4 flex-wrap">
              {topics.map((k) => (
                <Link
                  className="hover:underline"
                  key={k}
                  href={"/eventos?categoria=" + k}
                >
                  {categories[k]}
                </Link>
              ))}
              <span>
                {topics.length ? "· " : ""}
                {football ? (
                  <Link href="/futbol" className="hover:underline">
                    Fútbol · LigaPro
                  </Link>
                ) : (
                  provider
                )}
              </span>
            </div>
            <h1 className="mb-6 text-balance text-4xl md:text-5xl">
              {event.name}
            </h1>
            <div className="flex gap-3">
              <CalendarIcon className="sea shrink-0" size={21} />
              {postponed ? (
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
                  <p className="font-bold first-letter:uppercase">
                    {format(eventDate(startAt), "EEEE d 'de' MMMM 'de' yyyy", {
                      locale: es,
                    })}
                  </p>
                  <p className="text-muted-foreground">
                    {format(eventDate(startAt), "HH:mm")}
                    {event.organizer &&
                      !multiDay &&
                      startAt !== endAt &&
                      " – " + format(eventDate(endAt), "HH:mm")}
                    {multiDay &&
                      " · Hasta el " +
                        format(
                          eventDate(endAt),
                          event.organizer
                            ? "d 'de' MMMM, HH:mm"
                            : "d 'de' MMMM",
                          { locale: es },
                        )}
                  </p>
                </div>
              )}
            </div>
            {!ended &&
              !times.length &&
              startAt !== endAt &&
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
            {stadium && (
              <Link href={"/futbol/" + stadium.slug} className="link-more mt-3">
                Guía del estadio y próximos eventos <ArrowRight size={16} />
              </Link>
            )}
            <PlanActions event={card} now={now} ended={ended} />
            <div className="paper mt-6 p-5">
              <p className="mb-1 text-xl font-bold">
                {ended
                  ? started && visibleUntil(event) >= now
                    ? "Ya pasó la hora de inicio"
                    : "Evento finalizado"
                  : times.length
                    ? "Entradas por función"
                    : priceLabel(event)}
              </p>
              {!ended && event.sale_status === "sold_out" && (
                <p>Entradas agotadas en la boletería oficial.</p>
              )}
              {!ended &&
                !postponed &&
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
              {event.url && !ended && event.sale_status !== "sold_out" && (
                <a {...attrs} className="pill mt-4">
                  {ticketAction()}
                  <ArrowRight size={18} />
                </a>
              )}
              {!ended &&
                alternatives.map(
                  (other) =>
                    other.url &&
                    !saleLabel(other.sale_status) && (
                      <a
                        key={other.slug}
                        className="link-more mt-3"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={other.url}
                      >
                        Ver entradas en{" "}
                        {providers[other.slug.split("-")[0]] ||
                          "otra boletería"}{" "}
                        ↗
                      </a>
                    ),
                )}
              {announcement && host && !ended && !status && (
                <div>
                  <a
                    {...attrs}
                    href={host.ticketUrl}
                    className="link-more mt-3"
                  >
                    {host.ticketLabel} <ArrowRight size={16} />
                  </a>
                </div>
              )}
            </div>
          </section>
          {sellTimes.length > 0 && (
            <EventTicketBanner slug={event.slug} times={sellTimes} now={now} />
          )}
        </div>
        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1.12fr_1fr] lg:gap-12">
          <div className="space-y-9">
            <section>
              <h2 className="mb-4 text-3xl">
                {football ? "Sobre el partido" : "Sobre el evento"}
              </h2>
              {event.description?.replace(/<[^>]+>/g, "").trim() ? (
                <div
                  className={
                    "break-words leading-relaxed text-muted-foreground [&_p]:mb-3 " +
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
              {organizer && (
                <p className="mt-2 break-words">
                  <strong>Organiza</strong> ·{" "}
                  {eventLd.organizer ? (
                    <a
                      className="underline underline-offset-4"
                      href={eventLd.organizer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {organizer}
                    </a>
                  ) : (
                    organizer
                  )}
                </p>
              )}
            </section>
            {canBuy && event.tickets && event.tickets.length > 0 && (
              <section className="google-auto-adsense-exclude min-w-0 [overflow-wrap:anywhere]">
                <h2 className="mb-3 text-3xl">Entradas</h2>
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
          </div>
          {event.location_name && (
            <div>
              <section className="paper mb-8 p-5">
                <h2 className="mb-4 text-2xl">Antes de ir</h2>
                <dl className="space-y-3 text-sm">
                  {[
                    ["Edad", published(age)],
                    [
                      "Apertura de puertas",
                      municipal && !event.slug.startsWith("municipio-cacao-")
                        ? "Espacio público"
                        : published(
                            info.doors ??
                              (football
                                ? event.information?.match(
                                    /Apertura de puertas (\d{1,2}:\d{2})/,
                                  )?.[1]
                                : undefined),
                          ),
                    ],
                    [
                      "Duración",
                      postponed
                        ? "Por confirmar"
                        : durationLabel ||
                          (!times.length && duration > 0
                            ? "Hasta el " + sessionLabel(endAt)
                            : "Hora de cierre sin confirmar"),
                    ],
                    ["Accesibilidad", published(access)],
                    ["Estacionamiento", published(parking)],
                    [
                      "Cargos",
                      municipal && event.tickets?.some((t) => t.price === 0)
                        ? "Entrada libre"
                        : race
                          ? "IVA incluido"
                          : hasCharges
                            ? "Ver detalle por localidad"
                            : "Confirmar con la fuente",
                    ],
                  ].map(([key, value]) => (
                    <div
                      key={key}
                      className="flex flex-wrap justify-between gap-2 border-b pb-2"
                    >
                      <dt className="font-bold">{key}</dt>
                      <dd className="text-muted-foreground">{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-sm text-muted-foreground">
                  {event.organizer
                    ? "Actualizado por el organizador"
                    : "Fuente consultada · " + provider}{" "}
                  ·{" "}
                  {format(
                    new TZDate(event.last_updated, zone),
                    "d MMM yyyy, HH:mm",
                    { locale: es },
                  )}{" "}
                  (Ecuador)
                </p>
                <Report target={event.slug} />
                <a
                  className="link-more mt-3 text-sm"
                  href={reportUrl(event.name, url)}
                >
                  Reportar un dato por correo <ArrowRight size={16} />
                </a>
              </section>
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
              <section id="mapa">
                <h2 className="mb-4 text-3xl">Cómo llegar</h2>
                <NearViewport className="block h-64 w-full rounded-2xl bg-muted">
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
                </NearViewport>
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
            </div>
          )}
        </div>
        {!!related.length && (
          <section className="mt-14">
            <h2 className="section-title mb-6">También te puede interesar</h2>
            <Cards now={now} rows={related} initialPosters={0} />
          </section>
        )}
      </Container>
    </>
  );
}
