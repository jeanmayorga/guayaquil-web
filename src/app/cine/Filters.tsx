"use client";
import { Captions, Check, Moon, MapPin, SlidersHorizontal } from "lucide-react";
import { chain, fullCinema } from "@/lib/city/cinema-links";
import { cinemaPoints } from "@/lib/city/locations";
import { type Filters } from "@/lib/city/cinema-search";
import { OriginPicker, type Origin } from "../hoy/Origin";
import { track } from "@/components/analytics";
import { useState, type ReactNode } from "react";

export function QuickFilters({
  locked,
  filters,
  change,
  origin,
  setOrigin,
  venues,
  children,
  prices,
}: {
  locked?: boolean;
  filters: Filters;
  change: (v: Partial<Filters>) => void;
  origin?: Origin;
  setOrigin: (v: Origin | undefined) => void;
  venues?: string[];
  children?: ReactNode;
  prices: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [near, setNear] = useState(false);
  const night = filters.from === "19:00";
  const active = !!(
    (!locked && filters.venue) ||
    (!locked && filters.chain && !venues) ||
    filters.cheap ||
    (!night && filters.from) ||
    near
  );
  function toggle(v: Partial<Filters>, key: string) {
    change(v);
    track("cine_compare", { order: key });
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          className="chip min-h-11 justify-center !gap-1 max-sm:flex-1 max-sm:!px-2 max-sm:!text-xs"
          aria-pressed={night}
          onClick={() => toggle({ from: night ? "" : "19:00" }, "noche")}
        >
          {night ? <Check size={15} /> : <Moon size={15} />}Desde las 19:00
        </button>
        <button
          type="button"
          className="chip min-h-11 justify-center !gap-1 max-sm:flex-1 max-sm:!px-2 max-sm:!text-xs"
          aria-pressed={filters.sub}
          onClick={() => toggle({ sub: !filters.sub }, "subtitulos")}
        >
          {filters.sub ? <Check size={16} /> : <Captions size={16} />}
          Subtitulada
        </button>
        <button
          type="button"
          aria-label="Más filtros"
          aria-expanded={open}
          className="chip min-h-11 !px-3"
          aria-pressed={active || open}
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal size={16} />
          <span className="hidden sm:inline">Filtros</span>
        </button>
      </div>
      <div hidden={!open} className="mt-2">
        <div className="paper grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3">
          {!locked && (
            <select
              className="field-input"
              aria-label="Complejo"
              value={filters.venue}
              onChange={(e) => change({ venue: e.target.value })}
            >
              <option value="">Todos los cines</option>
              {(venues ?? Object.keys(cinemaPoints))
                .filter(
                  (n) =>
                    !filters.chain || chain(n).toLowerCase() === filters.chain,
                )
                .map((name) => (
                  <option key={name} value={name}>
                    {fullCinema(name)}
                  </option>
                ))}
            </select>
          )}
          <label className="flex min-w-0 items-center gap-2 text-sm font-bold">
            Desde
            <input
              aria-label="Desde"
              className="field-input"
              type="time"
              value={filters.from}
              onChange={(e) => change({ from: e.target.value })}
            />
          </label>
          {children}
          <div className="col-span-full flex flex-wrap gap-2">
            <button
              className="chip"
              aria-pressed={near}
              onClick={() => {
                setNear(!near);
                setOrigin(undefined);
                toggle({ cheap: false }, "cerca");
              }}
            >
              <MapPin size={16} />
              Cerca de mí
            </button>
            {prices && (
              <button
                className="chip"
                aria-pressed={filters.cheap}
                onClick={() => {
                  setNear(false);
                  setOrigin(undefined);
                  toggle({ cheap: !filters.cheap }, "precio");
                }}
              >
                Más económica
              </button>
            )}
          </div>
          {near && (
            <div className="col-span-full">
              <OriginPicker origin={origin} onChange={setOrigin} />
            </div>
          )}
        </div>
      </div>
      {filters.cheap && (
        <p className="my-2 text-sm text-muted-foreground">
          Primero las tarifas generales verificadas. Las funciones sin precio se
          muestran al final.
        </p>
      )}
    </>
  );
}
