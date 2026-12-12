"use client";

import { useMemo, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  ArrowUpRight,
  Clock3,
  Footprints,
  Landmark,
  LayoutGrid,
  Map,
  MapPin,
  Search,
  Trees,
  Utensils,
  X,
} from "lucide-react";
import { IntentLink as Link } from "@/components/IntentLink";
import { categories, filterPlaces, type PlaceCard } from "./explore";

const GuideMap = dynamic(() => import("./GuideMap"), {
  ssr: false,
  loading: () => (
    <p
      role="status"
      className="grid h-80 place-items-center rounded-2xl bg-muted"
    >
      Cargando mapa…
    </p>
  ),
});

const icons = {
  paseos: Footprints,
  historia: Landmark,
  naturaleza: Trees,
  gastronomia: Utensils,
};
const filters = Object.keys(categories) as (keyof typeof categories)[];

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener("guide-change", onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener("guide-change", onChange);
  };
}

function update(changes: { tipo?: string; q?: string; vista?: string }) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  history.replaceState(null, "", url);
  window.dispatchEvent(new Event("guide-change"));
}

export function PlaceExplorer({ cards }: { cards: PlaceCard[] }) {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => "",
  );
  const params = new URLSearchParams(search);
  const query = params.get("q") || "";
  const type = filters.find((key) => key === params.get("tipo")) || "";
  const map = params.get("vista") === "mapa";
  const results = useMemo(
    () => filterPlaces(cards, type, query),
    [cards, type, query],
  );

  return (
    <section
      className="mt-9 scroll-mt-5 md:mt-11"
      id="lugares"
      aria-labelledby="places-heading"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="places-heading" className="section-title">
          Qué visitar
        </h2>
        <button
          onClick={() => update({ vista: map ? "" : "mapa" })}
          className="link-more min-h-11"
        >
          {map ? (
            <LayoutGrid size={18} aria-hidden />
          ) : (
            <Map size={18} aria-hidden />
          )}
          {map ? "Ver tarjetas" : "Ver mapa"}
        </button>
      </div>
      <div className="mb-6 mt-4 flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Tipo de paseo"
        >
          <button
            className="chip"
            aria-pressed={!type}
            onClick={() => update({ tipo: "" })}
          >
            Todos
          </button>
          {filters.map((key) => {
            const Icon = icons[key];
            return (
              <button
                key={key}
                className="chip"
                aria-pressed={type === key}
                onClick={() => update({ tipo: key })}
              >
                <Icon
                  size={17}
                  className={type === key ? "" : "sea"}
                  aria-hidden
                />
                {categories[key]}
              </button>
            );
          })}
        </div>
        <div className="flex min-h-11 items-center gap-2 rounded-full border bg-card pl-4 pr-1 text-sm focus-within:ring-2 focus-within:ring-ring lg:w-[min(27vw,330px)]">
          <Search
            size={18}
            className="shrink-0 text-muted-foreground"
            aria-hidden
          />
          <input
            className="min-w-0 flex-1 bg-transparent py-2 text-base placeholder:text-muted-foreground focus-visible:outline-none lg:text-sm"
            name="q"
            type="search"
            autoComplete="off"
            maxLength={80}
            value={query}
            onChange={(event) => update({ q: event.currentTarget.value })}
            aria-label="Buscar por lugar o zona"
            placeholder="Buscar por lugar o zona…"
          />
        </div>
      </div>
      <div
        role="status"
        className={
          query || type
            ? "mb-4 flex items-center justify-between gap-3 text-sm font-semibold text-muted-foreground"
            : "sr-only"
        }
      >
        {results.length === 1 ? "1 lugar" : results.length + " lugares"}
        {(query || type) && (
          <button
            onClick={() => update({ tipo: "", q: "" })}
            className="sea inline-flex items-center gap-1 py-1"
          >
            <X size={16} aria-hidden /> Limpiar filtros
          </button>
        )}
      </div>
      {!results.length ? (
        <div className="rounded-2xl bg-secondary px-5 py-10 text-center">
          <h3 className="text-xl">No encontramos lugares con esos filtros</h3>
          <p className="mt-2 text-muted-foreground">
            Prueba con otra zona o elige otro tipo de paseo.
          </p>
        </div>
      ) : map ? (
        <GuideMap key={results.map((p) => p.slug).join(",")} places={results} />
      ) : (
        <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((place, index) => (
            <Link
              key={place.slug}
              href={"/sobre-guayaquil/" + place.slug}
              className="group flex flex-col rounded-2xl"
            >
              <div className="relative isolate aspect-[1.8] overflow-hidden rounded-[18px] bg-muted">
                <Image
                  src={place.photo}
                  loading={index === 0 ? "eager" : "lazy"}
                  alt=""
                  fill
                  sizes="(max-width: 639px) 91vw, (max-width: 1023px) 45vw, (max-width: 1340px) 30vw, 394px"
                  className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
                <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-[#062632]/85 px-3 py-1.5 text-xs font-bold text-white">
                  <MapPin size={14} aria-hidden /> {place.zone}
                </span>
              </div>
              <h3 className="mt-3.5 flex items-start justify-between gap-2 text-balance text-[1.4rem] leading-tight group-hover:text-[var(--sea)]">
                {place.name}
                <ArrowUpRight
                  size={21}
                  className="sea mt-1 shrink-0"
                  aria-hidden
                />
              </h3>
              <p className="mt-1.5 text-pretty text-[0.95rem] leading-relaxed text-muted-foreground">
                {place.summary}
              </p>
              <span className="sea mt-auto pt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
                <Clock3 size={15} aria-hidden />
                <span className="sr-only">Tiempo sugerido</span>
                {place.duration}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
