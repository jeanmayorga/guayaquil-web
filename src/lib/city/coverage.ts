import { cinemaPoints } from "./locations";
import { type Showing, upcoming } from "./cinema";
import { chain } from "./cinema-links";

export function coverage(shows: Showing[], now: string) {
  const day = now.slice(0, 10);
  const sources = Object.keys(cinemaPoints).map((cinema) => {
    const today = shows.filter(
      (s) => s.cinema === cinema && s.time.startsWith(day + "T"),
    );
    const future = today.filter((s) => upcoming(s, now));
    const fresh = future.filter((s) => s.priceCents && !s.previousPrice).length;
    const previous = future.filter((s) => s.previousPrice).length;
    const special = future.filter(
      (s) => s.specialCents && !s.priceCents,
    ).length;
    const priceRequired = chain(cinema) === "Multicines";
    return {
      cinema,
      sessions: today.length,
      upcoming: future.length,
      finished: today.length - future.length,
      prices: priceRequired
        ? {
            fresh,
            previous,
            special,
            unknown: future.length - fresh - previous - special,
          }
        : "login",
      state: !today.length
        ? "missing"
        : !future.length
          ? "finished"
          : priceRequired && fresh + special < future.length
            ? "partial"
            : "ok",
    };
  });
  return {
    day,
    ok: sources.every((s) => s.state !== "missing" && s.state !== "partial"),
    sources,
  };
}
