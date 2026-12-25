import Link from "next/link";
import { ChainLogo } from "./CinemaIdentity";
import { cinemaPlace } from "@/lib/city/cinema-places";
import { MapPin } from "lucide-react";
import {
  chains,
  chainPath,
  cinemaPages,
  type CinemaPage,
} from "@/lib/city/cinema-venues";
import { cinemaPoints } from "@/lib/city/locations";
import { directory } from "@/lib/city/catalog";
import { food, foodPath } from "@/lib/local/food";
import { distance } from "../events/venues";
import { priceFor, dollars } from "@/lib/city/cinema-search";
import type { Showing } from "@/lib/city/cinema";

export function Venues({ page }: { page?: CinemaPage }) {
  return (
    <nav
      aria-label="Cartelera por cine"
      className="mt-7 grid gap-5 sm:grid-cols-2"
    >
      {chains.map((brand) => (
        <div key={brand}>
          <Link
            className="link-more text-lg"
            prefetch={false}
            href={chainPath(brand)}
          >
            <ChainLogo brand={brand} /> en Guayaquil →
          </Link>
          <div className="mt-2 flex flex-wrap gap-2">
            {cinemaPages
              .filter((p) => p.venue && p.brand === brand && p !== page)
              .map((p) => (
                <Link
                  key={p.path}
                  className="chip"
                  aria-label={p.name}
                  href={p.path}
                  prefetch={false}
                >
                  {p.name.slice(brand.length + 1)}
                </Link>
              ))}
          </div>
        </div>
      ))}
    </nav>
  );
}
export function VenueDetails({
  page,
  rows,
  now,
}: {
  page: CinemaPage;
  rows: Showing[];
  now: string;
}) {
  if (!page.venue) return null;
  const { area, street, directions } = cinemaPlace(page.venue);
  const point = cinemaPoints[page.venue],
    [lat, lon] = point;
  const bbox = [lon - 0.008, lat - 0.005, lon + 0.008, lat + 0.005].join(",");
  const restaurants = [
    ...directory().filter((i) => i.kind),
    ...food.map((r) => ({ ...r, href: foodPath(r) })),
  ]
    .flatMap((i) =>
      i.point && i.href.startsWith("/")
        ? [{ name: i.name, href: i.href, km: distance(point, i.point) }]
        : [],
    )
    .sort((a, b) => a.km - b.km)
    .slice(0, 3);
  const prices = rows.flatMap((s) => {
    const c = priceFor(s);
    return c && s.time >= now ? [c] : [];
  });
  return (
    <section className="paper mt-5 grid gap-4 p-4 md:grid-cols-2">
      <div>
        <h2 className="text-xl font-extrabold">Cómo llegar a {page.name}</h2>
        <p className="mt-2 font-semibold">
          {area} · {street}
        </p>
        <p className="mt-2 text-sm">
          {prices.length
            ? "Entradas generales desde " +
              dollars(Math.min(...prices)) +
              " en las funciones con tarifa publicada."
            : page.brand === "Supercines"
              ? "Inicia sesión en Supercines para consultar precios."
              : "Consulta el precio en la boletería de Multicines."}
        </p>
        <a
          href={directions}
          className="link-more mt-3"
          target="_blank"
          rel="noopener noreferrer"
        >
          <MapPin size={16} />
          Abrir en Google Maps ↗
        </a>
        <h3 className="mb-1 mt-4 font-bold">Dónde comer cerca</h3>
        <ul>
          {restaurants.map((r) => (
            <li key={r.href} className="py-1 text-sm">
              <Link className="link-more" prefetch={false} href={r.href}>
                {r.name}
              </Link>{" "}
              · {r.km.toFixed(1)} km
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-muted-foreground">
          Ubicación aproximada y distancias en línea recta.
        </p>
      </div>
      <iframe
        loading="lazy"
        className="h-60 w-full rounded-xl md:h-full"
        title={"Mapa de " + page.name}
        referrerPolicy="no-referrer"
        src={
          "https://www.openstreetmap.org/export/embed.html?bbox=" +
          bbox +
          "&layer=mapnik&marker=" +
          lat +
          "," +
          lon
        }
      />
    </section>
  );
}
