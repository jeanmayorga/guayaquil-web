import { distance } from "@/app/events/venues";
import type { Idea } from "@/lib/city/catalog";
import { monigotesStops, type Stop } from "@/lib/city/monigotes";

export function nearRoute(ideas: Idea[], stop?: Stop) {
  const points = stop ? [stop] : monigotesStops;
  const candidates = ideas
    .flatMap((i) => {
      if (!i.point || !i.href.startsWith("/") || i.href.startsWith("//"))
        return [];
      const km = Math.min(...points.map((s) => distance(s.point, i.point!)));
      return km <= 4 ? [{ ...i, km }] : [];
    })
    .sort((a, b) => a.km - b.km);
  const choices = [
    {
      label: "Evento",
      idea: candidates
        .filter((i) => i.start)
        .sort((a, b) => a.start!.localeCompare(b.start!))[0],
    },
    {
      label: "Dónde comer",
      idea: candidates.find((i) => i.kind === "Restaurante"),
    },
    {
      label: "Paseo",
      idea: candidates.find((i) => i.href.startsWith("/lugares/")),
    },
  ];
  return choices.flatMap(({ label, idea }) =>
    idea ? [{ label, ...idea }] : [],
  );
}
