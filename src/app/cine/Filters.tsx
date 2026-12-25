"use client";
import {
  Captions,
  Check,
  Moon,
  SlidersHorizontal,
  Search,
  LocateFixed,
} from "lucide-react";
import { chain, fullCinema } from "@/lib/city/cinema-links";
import { chains } from "@/lib/city/cinema-venues";
import { cinemaPoints } from "@/lib/city/locations";
import { type Filters } from "@/lib/city/cinema-search";
import { OriginPicker, type Origin } from "../hoy/Origin";
import { track } from "@/components/analytics";
import { useState, type ReactNode } from "react";

export function QuickFilters({
  finder,
  locked,
  filters,
  change,
  origin,
  setOrigin,
  venues,
  children,
  prices,
}: {
  finder?: { infinity: boolean; selected: boolean; toggleInfinity: () => void };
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
    (!finder && near)
  );
  function toggle(v: Partial<Filters>, key: string) {
    change(v);
    track("cine_compare", { order: key });
  }
  const nearButton = (
    <button
      type="button"
      className="chip min-h-11 justify-center max-sm:!px-3 max-sm:!text-[13px] max-[359px]:!px-2"
      aria-label="Cerca de mí"
      aria-pressed={near}
      aria-expanded={near}
      onClick={() => {
        setNear(!near);
        setOrigin(undefined);
        toggle({ cheap: false }, "cerca");
      }}
    >
      <LocateFixed size={17} aria-hidden />
      <span>
        Cerca<span className="max-[359px]:hidden"> de mí</span>
      </span>
    </button>
  );
  return (
    <>
      {finder && (
        <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 lg:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="relative min-w-0">
            <Search
              size={19}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              aria-label="Buscar cine, centro comercial o sector"
              className="field-input !pl-10 !text-base"
              placeholder="Cine o sector"
              maxLength={100}
              value={filters.query}
              onChange={(e) => change({ query: e.target.value, venue: "" })}
            />
          </label>
          <div
            role="group"
            aria-label="Cadena de cine"
            className="col-span-full row-start-2 grid grid-cols-[auto_1fr_1fr] rounded-full border bg-card p-0.5 lg:col-span-1 lg:col-start-2 lg:row-start-1"
          >
            {["", ...chains].map((brand) => (
              <button
                type="button"
                key={brand}
                className="min-h-10 rounded-full px-2.5 text-[13px] font-bold hover:bg-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:px-5 sm:text-sm"
                aria-pressed={filters.chain === brand.toLowerCase()}
                onClick={() =>
                  toggle(
                    { chain: brand.toLowerCase(), venue: "" },
                    brand.toLowerCase() || "todas",
                  )
                }
              >
                {brand || "Todos"}
              </button>
            ))}
          </div>
          {nearButton}
          {near && (
            <div className="col-span-full rounded-xl border bg-card p-3">
              <OriginPicker origin={origin} onChange={setOrigin} />
            </div>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          className="chip min-h-11 justify-center !gap-1 max-sm:flex-1 max-sm:!px-2 max-sm:!text-xs max-[359px]:!px-1 max-[359px]:[&_svg]:hidden"
          aria-label="Desde las 19:00"
          aria-pressed={night}
          onClick={() => toggle({ from: night ? "" : "19:00" }, "noche")}
        >
          {night ? <Check size={15} /> : <Moon size={15} />}
          {finder?.infinity ? (
            <>
              <span className="hidden sm:inline">Desde las 19:00</span>
              <span className="sm:hidden">19:00+</span>
            </>
          ) : (
            "Desde las 19:00"
          )}
        </button>
        <button
          type="button"
          className="chip min-h-11 justify-center !gap-1 max-sm:flex-1 max-sm:!px-2 max-sm:!text-xs max-[359px]:!px-1 max-[359px]:[&_svg]:hidden"
          aria-label="Subtitulada"
          aria-pressed={filters.sub}
          onClick={() => toggle({ sub: !filters.sub }, "subtitulos")}
        >
          {filters.sub ? <Check size={16} /> : <Captions size={16} />}
          {finder?.infinity ? (
            <>
              <span className="hidden sm:inline">Subtitulada</span>
              <span className="sm:hidden">SUB</span>
            </>
          ) : (
            "Subtitulada"
          )}
        </button>
        {finder?.infinity && (
          <button
            type="button"
            className="chip min-h-11 justify-center !gap-1 max-sm:flex-1 max-sm:!px-2 max-sm:!text-xs max-[359px]:!px-1 max-[359px]:[&_svg]:hidden"
            aria-pressed={finder.selected}
            onClick={finder.toggleInfinity}
          >
            {finder.selected && (
              <Check size={15} className="hidden sm:inline" aria-hidden />
            )}{" "}
            Infinity Vision
          </button>
        )}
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
              onChange={(e) =>
                change({
                  venue: e.target.value,
                  ...(finder ? { query: "" } : {}),
                })
              }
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
          {(!finder || prices) && (
            <div className="col-span-full flex flex-wrap gap-2">
              {!finder && nearButton}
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
          )}
          {near && !finder && (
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
