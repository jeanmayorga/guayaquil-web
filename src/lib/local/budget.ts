import { period } from "@/app/events/calendar";
import type { Idea } from "@/lib/city/catalog";
import { normalize } from "./barrios";

export function affordable(i: Idea, limit: number) {
  if (
    i.price == null ||
    !Number.isFinite(i.price) ||
    i.price < 0 ||
    i.price > limit ||
    i.estimate ||
    i.kind ||
    i.tags.includes("escapadas")
  )
    return false;
  const area = normalize([i.zone, i.address].join(" "));
  return (
    !!area &&
    !/\b(samborondon|samboro|teatro sanchez aguilar|duran|daule|la aurora|via a salitre|playas|quito|santa elena|milagro)\b/.test(
      area.replace("via a daule", ""),
    )
  );
}
export function selectPlans(
  ideas: Idea[],
  now: string,
  limit: number,
  when: string,
  topic: string,
) {
  const { start, until } = period(when, now);
  return ideas.filter(
    (i) =>
      affordable(i, limit) &&
      (!topic ||
        (topic === "parques"
          ? /^parque /i.test(i.name)
          : i.tags.includes(topic))) &&
      (i.start
        ? i.start >= start && (!until || i.start <= until)
        : when === "all"),
  );
}
