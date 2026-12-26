import Link from "next/link";
import { CalendarSearch, ArrowRight } from "lucide-react";
import { track } from "@/components/analytics";
import { routeResult, showMonigotes } from "@/lib/city/monigotes";
import {
  newYearQuery,
  newYearSeason,
  newYearDay,
  morning,
  newYearPath,
} from "@/lib/city/new-year";
import { defaults, type Filters } from "../discover";
import { alternatives } from "../alternatives";
import type { EventCard } from "../types";
import { Cards } from "./EventItem";

export function EmptyAgenda({
  live,
  filters,
  now,
  update,
}: {
  live: EventCard[];
  filters: Filters;
  now: string;
  update: (change: Partial<Filters>) => void;
}) {
  const { options, suggested } = alternatives(live, filters, now);
  const first = options[0];
  const monigote = showMonigotes(now) ? routeResult(filters.q) : undefined;
  const year =
    newYearSeason(now) &&
    (newYearQuery(filters.q) || [newYearDay, morning].includes(filters.dia));
  function apply(change: Partial<Filters>) {
    track("agenda_alternative", { filter: Object.keys(change)[0] });
    update(change);
  }
  return (
    <section>
      <div className="paper mb-7 p-5">
        <h2 className="flex items-start gap-3 text-xl font-extrabold">
          <CalendarSearch className="sea mt-0.5 shrink-0" aria-hidden />
          No hay eventos con esa selección
        </h2>
        {monigote && (
          <Link href={monigote.href} className="link-more mt-3 min-h-11">
            Ver {monigote.name} en la ruta <ArrowRight size={16} />
          </Link>
        )}
        {year && (
          <Link href={newYearPath} className="link-more mt-3 min-h-11">
            Ver la guía de fin de año con cenas y fiestas{" "}
            <ArrowRight size={16} />
          </Link>
        )}
        {filters.precio === "gratis" && (
          <Link href="/planes/gratis" className="link-more mt-3 min-h-11">
            Explorar paseos gratis <ArrowRight size={16} />
          </Link>
        )}
        {options.length > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            Cambia un filtro y conserva los demás.
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {options.map(({ label, change, cards }) => (
            <button
              key={label}
              className="chip min-h-11"
              onClick={() => apply(change)}
            >
              {label} · {cards.length}
            </button>
          ))}
          <button
            className="link-more min-h-11 px-2"
            onClick={() => {
              track("agenda_alternative", { filter: "reset" });
              update(defaults);
            }}
          >
            Ver todos los próximos
          </button>
        </div>
      </div>
      {suggested.length > 0 ? (
        <>
          <h3 className="mb-4 text-xl font-extrabold">
            {first
              ? "Alternativas · " + first.label
              : "Otros eventos próximos sin filtros"}
          </h3>
          <Cards
            now={now}
            rows={suggested}
            priceFilter={
              first && first.change.precio === undefined ? filters.precio : ""
            }
          />
        </>
      ) : (
        <Link className="pill" href="/descubrir">
          Explorar otros planes
        </Link>
      )}
    </section>
  );
}
