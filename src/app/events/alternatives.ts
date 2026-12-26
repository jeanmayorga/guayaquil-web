import { period } from "./calendar";
import { defaults, matches, type Filters } from "./discover";
import { forPeriod } from "./sessions";
import type { EventCard } from "./types";

export function selectedDates({ dia, tab }: Filters, now: string) {
  return dia
    ? {
        start: dia === now.slice(0, 10) ? now : dia + "T00:00:00",
        until: dia + "T23:59:59",
      }
    : period(tab, now);
}

// No se cambian los filtros automáticamente. Cada opción indica qué se quitará.
export function alternatives(rows: EventCard[], filters: Filters, now: string) {
  const changes: [string, Partial<Filters>][] = [];
  if (filters.franja) changes.push(["Cualquier hora", { franja: "" }]);
  if (filters.dia || filters.tab !== "all")
    changes.push(["Otras fechas", { tab: "all", dia: "" }]);
  if (filters.zona) changes.push(["Todas las localidades", { zona: "" }]);
  if (filters.categoria)
    changes.push(["Todas las categorías", { categoria: "" }]);
  if (filters.precio) changes.push(["Cualquier precio", { precio: "" }]);
  if (filters.q) changes.push(["Sin el texto de búsqueda", { q: "" }]);
  const available = rows.filter(
    (e) => !["inactive", "sold_out", "postponed"].includes(e.sale_status ?? ""),
  );
  function search(f: Filters) {
    const { start, until } = selectedDates(f, now);
    return available
      .flatMap((e) => {
        const card = forPeriod(e, start, until, f.franja);
        return card && matches(card, f) ? [card] : [];
      })
      .sort((a, b) => a.start_at.localeCompare(b.start_at));
  }
  const options = changes.flatMap(([label, change]) => {
    const cards = search({ ...filters, ...change });
    return cards.length ? [{ label, change, cards }] : [];
  });
  return {
    options: options.slice(0, 3),
    suggested: (options[0]?.cards ?? search(defaults)).slice(0, 3),
  };
}
