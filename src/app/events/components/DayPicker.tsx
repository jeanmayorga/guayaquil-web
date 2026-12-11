import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { addMonths, format, getDaysInMonth } from "date-fns";
import { eventDate, monthLabel } from "../calendar";
import { type Filters, matches } from "../discover";
import { forPeriod } from "../sessions";
import type { EventCard } from "../types";

export function DayPicker({
  events,
  now,
  start,
  filters,
  update,
}: {
  events: EventCard[];
  now: string;
  start: string;
  filters: Filters;
  update: (f: Partial<Filters>) => void;
}) {
  const [month, setMonth] = useState(start.slice(0, 7));
  const first = eventDate(month + "-01T00:00:00");
  const last = [month, ...events.map((e) => e.end_at.slice(0, 7))]
    .sort()
    .at(-1)!;
  function move(n: number) {
    setMonth(format(addMonths(first, n), "yyyy-MM"));
  }
  return (
    <section
      className="paper mt-4 grid gap-6 p-4 md:grid-cols-[1fr_2fr] md:p-6"
      aria-label="Escoger fecha"
    >
      <div>
        <p className="eyebrow">Elige un día</p>
        <h2 aria-live="polite" className="my-2 text-2xl">
          {monthLabel(month)}
        </h2>
        <div className="flex items-center gap-2">
          <button
            aria-label="Mes anterior"
            className="chip disabled:opacity-40"
            disabled={month <= now.slice(0, 7)}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            aria-label="Mes siguiente"
            className="chip disabled:opacity-40"
            disabled={month >= last}
            onClick={() => move(1)}
          >
            <ChevronRight size={18} />
          </button>
          {filters.dia && (
            <button
              className="link-more text-sm"
              onClick={() => update({ dia: "" })}
            >
              Quitar día
            </button>
          )}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          El punto indica que hay planes para ese día. El horario se filtra por
          hora de inicio.
        </p>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((d) => (
          <span key={d} className="mb-1 text-muted-foreground">
            {d}
          </span>
        ))}
        {Array.from({ length: getDaysInMonth(first) }, (_, i) => {
          const day = month + "-" + String(i + 1).padStart(2, "0");
          const past = day < now.slice(0, 10);
          const count = past
            ? 0
            : events.filter((e) => {
                const found = forPeriod(
                  e,
                  day === now.slice(0, 10) ? now : day + "T00:00:00",
                  day + "T23:59:59",
                  filters.franja,
                );
                return found && matches(found, filters);
              }).length;
          return (
            <button
              key={day}
              disabled={past}
              aria-pressed={day === filters.dia}
              data-date={day}
              aria-label={
                i + 1 + " de " + monthLabel(month) + " · " + count + " eventos"
              }
              style={
                i ? {} : { gridColumnStart: ((first.getDay() + 6) % 7) + 1 }
              }
              className={
                "flex h-11 flex-col items-center justify-center rounded-xl hover:ring-1 disabled:opacity-40 aria-pressed:bg-primary aria-pressed:text-primary-foreground " +
                (count ? "bg-secondary font-bold" : "")
              }
              onClick={() => update({ dia: day === filters.dia ? "" : day })}
            >
              {i + 1}
              <span
                aria-hidden
                className={
                  "mt-0.5 size-1.5 rounded-full bg-current " +
                  (!count ? "invisible" : "")
                }
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
