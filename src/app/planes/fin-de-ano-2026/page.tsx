import Link from "next/link";
import { ArrowUpRight, Clock3, MapPin, CalendarDays } from "lucide-react";
import { Hero, Trail, localMeta } from "@/components/Local";
import { MonigotesBanner } from "@/components/MonigotesBanner";
import { showMonigotes } from "@/lib/city/monigotes";
import {
  celebrations,
  newYearDay,
  newYearEnd,
  newYearPath,
  morning,
} from "@/lib/city/new-year";
import { localNow } from "../../events/calendar";
import { upcomingCards } from "../../events/listing";
import { forPeriod } from "../../events/sessions";
import { Cards } from "../../events/components/EventItem";
import { uniqueEvents, eventPath } from "@/lib/urls";
import { GuideSave } from "@/components/GuideSave";
import { CelebrationCalendar } from "./CelebrationCalendar";

const title = "Fin de año 2026 en Guayaquil";
const description =
  "Qué hacer el 31 de diciembre en Guayaquil. Compara cenas y fiestas con precios y horarios, visita los monigotes y encuentra eventos del 1 de enero de 2027.";
const image = "/guia/malecon.jpg";
export const revalidate = 300;

export function generateMetadata() {
  return {
    ...localMeta(
      newYearPath,
      title + " · Cenas y fiestas del 31",
      description,
      image,
    ),
    robots: { index: localNow() < newYearEnd, follow: true },
  };
}

export default async function NewYear() {
  const now = localNow();
  const archive = now >= newYearEnd;
  const rows = archive
    ? []
    : uniqueEvents(await upcomingCards(now)).filter(
        (e) => e.sale_status !== "postponed" && e.sale_status !== "inactive",
      );
  const groups = [
    {
      label: "Eventos del 31 de diciembre",
      from: newYearDay + "T00:00:00",
      until: newYearDay + "T23:59:59",
    },
    {
      label: "Madrugada del 1 de enero",
      from: morning + "T00:00:00",
      until: morning + "T07:59:59",
    },
  ].map(({ label, from, until }) => ({
    label,
    events: rows.flatMap((e) => {
      const selected = forPeriod(e, now > from ? now : from, until);
      return selected && selected.start_at >= from && selected.start_at <= until
        ? [selected]
        : [];
    }),
  }));
  const listed = celebrations.filter((c) => c.end > now);
  const items: [string, string][] = [
    ...listed.map((c): [string, string] => [newYearPath + "#" + c.id, c.title]),
    ...groups.flatMap((g) =>
      g.events.map((e): [string, string] => [eventPath(e), e.name]),
    ),
  ];
  return (
    <div className="wrap pb-12 pt-2">
      <Trail
        steps={[[newYearPath, title]]}
        description={description}
        items={items}
      />
      <Hero
        title={title}
        tag="Jueves 31 de diciembre"
        image={image}
        intro={
          archive
            ? "Esta edición terminó. Explora los próximos eventos de Guayaquil."
            : "Elige dónde cenar y dónde recibir el 2027. Compara horarios, precios por persona y planes después de medianoche."
        }
      >
        <div className="mt-5 flex flex-wrap gap-3">
          {listed.length > 0 && (
            <a
              href="#cenas"
              className="rounded-full bg-[#ffdf9b] px-4 py-3 text-sm font-extrabold text-[#113741]"
            >
              Ver cenas y fiestas
            </a>
          )}
          <Link
            href="/eventos"
            className="inline-flex items-center gap-2 px-2 text-sm font-bold hover:underline"
          >
            <CalendarDays size={17} /> Toda la agenda
          </Link>
        </div>
      </Hero>
      {!archive && <GuideSave id="guia-fin-de-ano-2026" name={title} />}

      {listed.length > 0 && (
        <section id="cenas" className="mt-8 scroll-mt-5">
          <p className="eyebrow mb-2">Noche del 31</p>
          <h2 className="section-title">Cenas y fiestas en hoteles</h2>
          <p className="mb-4 mt-2 max-w-3xl text-sm text-muted-foreground">
            Horarios de Guayaquil. Confirma el precio final y los cupos con cada
            hotel antes de reservar.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {listed.map((c) => (
              <article
                id={c.id}
                key={c.id}
                className="paper flex scroll-mt-6 flex-col gap-3 p-5"
              >
                <p className="sea flex items-center gap-2 text-sm font-bold">
                  <Clock3 size={16} aria-hidden />
                  {c.start <= now
                    ? "En curso · Hasta las "
                    : c.start.slice(11, 16) + " – "}
                  {c.end.slice(11, 16)}
                  {c.end.startsWith(morning) && " del 1 ene"}
                </p>
                <h3 className="text-2xl font-extrabold">{c.title}</h3>
                <p className="flex items-start gap-2 text-sm font-bold">
                  <MapPin size={16} aria-hidden className="mt-0.5 shrink-0" />
                  {c.venue}
                </p>
                <p className="mb-2 text-sm leading-relaxed text-muted-foreground">
                  {c.info}
                </p>
                <p className="mt-auto border-t pt-3 font-extrabold">
                  {c.price
                    ? "$" + c.price + " por persona + impuestos"
                    : "Precio por confirmar"}
                </p>
                {c.start > now && <CelebrationCalendar item={c} />}
                <a
                  className="link-more min-h-11 text-sm"
                  data-action="year_end_source"
                  href={c.source}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {c.sourceName}
                  <ArrowUpRight size={16} aria-hidden />
                </a>
              </article>
            ))}
          </div>
        </section>
      )}
      {groups.map(
        ({ label, events }) =>
          events.length > 0 && (
            <section key={label} className="mt-9">
              <h2 className="section-title mb-5">{label}</h2>
              <Cards rows={events} now={now} />
            </section>
          ),
      )}
      {showMonigotes(now) && (
        <section className="mt-9">
          <h2 className="section-title">Un paseo por el suroeste</h2>
          <MonigotesBanner />
        </section>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/planes/gratis" className="chip">
          Planes gratis
        </Link>
        <Link href="/comer" className="chip">
          Dónde comer
        </Link>
        <Link href="/planes/fin-de-semana" className="chip">
          Este fin de semana
        </Link>
      </div>
    </div>
  );
}
