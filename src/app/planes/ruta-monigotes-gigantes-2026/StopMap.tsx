"use client";

import { useRef, useState } from "react";
import { MapPin, ArrowUpRight } from "lucide-react";
import { monigotesStops, monigotesMapUrl } from "@/lib/city/monigotes";

export function StopMap() {
  const [selected, select] = useState<string | null>(null);
  const stop = monigotesStops.find((item) => item.id === selected);
  const panel = useRef<HTMLDivElement>(null);

  function choose(id: string) {
    select(id);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "nearest" });
    });
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div
        id="monigotes-map"
        ref={panel}
        tabIndex={-1}
        aria-labelledby="stop-title"
        className="paper min-w-0 scroll-mt-4 p-4 lg:sticky lg:top-24"
      >
        <h2
          id="stop-title"
          className="text-xl font-extrabold"
          aria-live="polite"
        >
          {stop?.name ?? "Mapa de ubicaciones"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {stop
            ? "Ubicación aproximada según las calles publicadas."
            : "Elige una parada para ver el cruce de calles en Google Maps."}
        </p>
        {stop ? (
          <>
            <button
              className="link-more mt-2 text-sm lg:hidden"
              onClick={() =>
                document.getElementById("stop-" + stop.id)?.focus()
              }
              type="button"
            >
              Volver a las paradas
            </button>
            <iframe
              key={stop.id}
              title={"Mapa de " + stop.address}
              src={monigotesMapUrl(stop.address, true)}
              className="mt-4 h-72 w-full rounded-xl border"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
            <a
              href={monigotesMapUrl(stop.address)}
              className="link-more mt-3"
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir {stop.address} en Google Maps{" "}
              <ArrowUpRight size={16} aria-hidden />
            </a>
          </>
        ) : (
          <div className="mt-4 flex min-h-36 items-center justify-center rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
            <MapPin className="mr-2 shrink-0" aria-hidden /> Selecciona una de
            las 11 paradas.
          </div>
        )}
      </div>
      <ol className="grid gap-3" aria-label="Paradas de la ruta">
        {monigotesStops.map((item, index) => (
          <li
            key={item.id}
            className="paper flex flex-wrap items-center gap-3 p-3"
          >
            <span
              aria-hidden
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#005d57] text-sm font-bold text-white"
            >
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold">{item.name}</h3>
              <p className="text-sm text-muted-foreground">{item.address}</p>
            </div>
            <button
              type="button"
              id={"stop-" + item.id}
              className={
                "chip min-h-11" + (selected === item.id ? " selected" : "")
              }
              aria-pressed={selected === item.id}
              aria-controls="monigotes-map"
              aria-label={"Ver mapa de " + item.name}
              onClick={() => choose(item.id)}
            >
              <MapPin size={16} aria-hidden /> Mapa
            </button>
            <a
              href={monigotesMapUrl(item.address)}
              className="link-more min-h-11 min-w-10 justify-center text-sm"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={"Abrir dirección de " + item.name + " en Google Maps"}
            >
              <ArrowUpRight size={17} aria-hidden />
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
