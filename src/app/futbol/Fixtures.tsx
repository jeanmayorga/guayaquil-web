import { eventPath } from "@/lib/urls";
import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import type { Match } from "@/lib/ligapro";
import { eventDate } from "../events/calendar";
import { SavePlan } from "../events/components/SavePlan";
import { priceLabel, venue } from "../events/discover";
import type { EventCard } from "../events/types";
import { calendarUrl, type Club } from "./clubs";

function Schedule({ games }: { games: EventCard[] }) {
  return (
    <ul className="paper divide-y">
      {games.map((e) => (
        <li
          className="relative [&>button]:top-1/2 [&>button]:-translate-y-1/2"
          key={e.slug}
        >
          <Link
            data-plan
            prefetch={false}
            data-slug={e.slug}
            href={eventPath(e)}
            className="group flex items-center gap-3 py-4 pl-3 pr-16 sm:gap-6 sm:pl-5 sm:pr-20"
          >
            {e.sale_status === "postponed" ? (
              <span className="w-16 shrink-0 text-sm">Fecha por confirmar</span>
            ) : (
              <time
                dateTime={e.start_at + "-05:00"}
                className="grid w-16 shrink-0 gap-0.5 rounded-xl bg-secondary py-2 text-center text-sm font-bold sm:w-24"
              >
                <span className="sea uppercase text-xs">
                  {format(eventDate(e.start_at), "d MMM", { locale: es })}
                </span>
                {e.start_at.slice(11, 16)}
              </time>
            )}
            <div className="grid min-w-0 flex-1 break-words [overflow-wrap:anywhere] items-center gap-1 md:grid-cols-[1fr_auto] md:gap-x-5">
              <h3 className="text-lg group-hover:underline sm:text-xl">
                {e.name}
              </h3>
              <span className="text-sm text-muted-foreground md:col-start-1">
                {venue(e)}
              </span>
              <span className="sea text-sm font-bold md:col-start-2 md:row-span-2 md:row-start-1">
                {priceLabel(e)}
              </span>
            </div>
            <ArrowRight className="sea hidden shrink-0 sm:block" size={18} />
          </Link>
          <SavePlan slug={e.slug} name={e.name} compact />
        </li>
      ))}
    </ul>
  );
}

export function Fixtures({ games }: { games: EventCard[] }) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title">Próximos partidos</h2>
        <a
          className="link-more"
          href={calendarUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Calendario de LigaPro <ExternalLink size={16} />
        </a>
      </div>
      {games.length ? (
        <>
          <Schedule games={games.slice(0, 4)} />
          {games.length > 4 && (
            <details className="mt-6">
              <summary className="sea mb-4 font-bold">
                Más partidos ({games.length - 4})
              </summary>
              <Schedule games={games.slice(4)} />
            </details>
          )}
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-secondary p-5 sm:px-6">
          <CalendarDays className="sea hidden sm:block" size={28} />
          <div className="min-w-[12rem] flex-1">
            <p className="font-bold">Aún no hay nuevas fechas confirmadas.</p>
            <p className="text-sm text-muted-foreground">
              Sigue a tu equipo y activa los avisos para enterarte del próximo
              partido en Guayaquil.
            </p>
          </div>
          <Link className="pill" href="/mis-planes#avisos">
            <Bell size={16} /> Configurar avisos
          </Link>
        </div>
      )}
    </section>
  );
}
export function Results({ games }: { games: Match[] }) {
  if (!games.length) return null;
  return (
    <section className="mt-12">
      <h2 className="section-title mb-5">Últimos resultados</h2>
      <ul className="divide-y border-y">
        {games.map((game) => (
          <li
            key={game.slug}
            className="grid gap-2 py-4 md:grid-cols-[1fr_2.7fr_1fr] md:items-center"
          >
            <time
              className="text-sm font-medium text-muted-foreground first-letter:uppercase"
              dateTime={game.start + "-05:00"}
            >
              {format(eventDate(game.start!), "EEE d MMM yyyy", { locale: es })}
            </time>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm font-bold sm:text-lg">
              <span className="text-right">{game.home}</span>
              <span className="rounded-lg bg-secondary px-3 py-1 tabular-nums">
                {game.homeScore} – {game.awayScore}
              </span>
              <span>{game.away}</span>
            </div>
            <span className="text-sm text-muted-foreground md:text-right">
              {game.stadium?.stadium}
            </span>
          </li>
        ))}
      </ul>
      <a href={calendarUrl} className="link-more mt-4">
        Ver todos los resultados en LigaPro <ArrowRight size={16} />
      </a>
    </section>
  );
}

export function PhotoCredit({ club }: { club: Club }) {
  return (
    <span className="block pt-2 text-xs text-muted-foreground">
      Foto de{" "}
      <a
        className="underline"
        href={"https://commons.wikimedia.org/wiki/File:" + club.file}
      >
        {club.author}
      </a>
      {" · "}
      <a className="underline" href={club.rights}>
        {club.license}
      </a>
    </span>
  );
}
