"use client";

import { useState } from "react";
import { ArrowUpRight, Navigation } from "lucide-react";
import { NearViewport } from "../components/NearViewport";

export function Directions({ places }: { places: string[] }) {
  const [index, setIndex] = useState(0);
  const selected = places[index] || places[0];
  // El nombre popular devuelve otra zona en Maps. La 38 y la G es el
  // cruce de Monseñor César Mosquera con Sígsig en el suroeste.
  // https://ubica.ec/explore/dir/guayaquil/60415489/1223347791
  const point =
    selected === "Calle 38 y la G, Guayaquil" ? "-2.214302,-79.937256" : null;
  const address = encodeURIComponent(point || selected);
  return (
    <section id="mapa" className="scroll-mt-6">
      <h2 className="text-2xl">Cómo llegar</h2>
      {places.length > 1 ? (
        <div
          className="mt-3 flex flex-wrap gap-2"
          role="group"
          aria-label="Elegir punto de encuentro"
        >
          {places.map((place, i) => (
            <button
              key={place}
              className="chip min-h-11 whitespace-normal"
              type="button"
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              {place.replace(/, Guayaquil$/i, "")}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-2 break-words text-sm text-muted-foreground">
          {selected}
        </p>
      )}
      <div className="my-1 flex flex-wrap gap-x-6 text-sm">
        <a
          className="link-more min-h-11 text-sm"
          href={"https://www.google.com/maps/dir/?api=1&destination=" + address}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Navigation size={16} aria-hidden /> Google Maps{" "}
          <ArrowUpRight size={15} aria-hidden />
        </a>
        <a
          className="link-more min-h-11 text-sm"
          href={
            "https://www.waze.com/ul?" +
            (point ? "ll=" : "q=") +
            address +
            "&navigate=yes"
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          Waze <ArrowUpRight size={15} aria-hidden />
        </a>
      </div>
      <NearViewport className="block h-64 w-full overflow-hidden rounded-2xl bg-muted">
        <iframe
          key={selected}
          title={"Mapa de " + selected}
          src={
            "https://maps.google.com/maps?q=" + address + "&z=15&output=embed"
          }
          loading="lazy"
          className="h-full w-full border-0"
        />
      </NearViewport>
    </section>
  );
}
