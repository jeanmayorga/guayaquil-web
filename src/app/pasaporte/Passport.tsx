"use client";
import { useEffect, useState } from "react";
import {
  Compass,
  Utensils,
  Landmark,
  Trees,
  Palette,
  Store,
  Check,
  MapPin,
  Stamp,
} from "lucide-react";
import { mapUrl } from "@/lib/local/barrios";
import { routes, readMarks, toggleMark, stopIds } from "@/lib/local/passport";
const key = "guayaquil.pasaporte.v1";
const icons = [Compass, Utensils, Landmark, Trees, Palette, Store];
const colors = [
  "#ffe3a7",
  "#ffc7b9",
  "#ddd3ff",
  "#b0ead1",
  "#ffcee2",
  "#b8e8ff",
];
export function Passport({ support }: { support: Record<string, string[]> }) {
  const [marks, setMarks] = useState<string[]>([]),
    [ready, setReady] = useState(false),
    [memory, localOnly] = useState(false);
  useEffect(() => {
    function restore() {
      try {
        setMarks(readMarks(localStorage.getItem(key)));
      } catch {
        localOnly(true);
      }
      setReady(true);
    }
    restore();
    function sync(e: StorageEvent) {
      if (e.key === key || !e.key) restore();
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function change(id: string) {
    const next = toggleMark(marks, id);
    setMarks(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      localOnly(true);
    }
  }
  const counts = routes.map(
    (r) => r.stops.filter((s) => marks.includes(s.id)).length,
  );
  const done = routes.filter((r, i) => counts[i] === r.stops.length);
  return (
    <>
      <section className="paper my-7 p-5 sm:p-7" id="avance">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Mi pasaporte</h2>
          <span role="status" className="text-sm font-bold">
            {marks.length} de {stopIds.length} visitas · {done.length} de{" "}
            {routes.length} sellos
          </span>
        </div>
        <div className="mb-6 mt-4 h-2 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-2 rounded-full bg-[#169981] transition-all"
            style={{ width: (100 * marks.length) / stopIds.length + "%" }}
          />
        </div>
        <nav
          aria-label="Rutas de mi pasaporte"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        >
          {routes.map((r, i) => {
            const Icon = icons[i],
              completed = counts[i] === r.stops.length;
            return (
              <a
                key={r.id}
                href={"#" + r.id}
                className="flex flex-col items-center gap-1 rounded-xl p-2 text-center hover:bg-secondary"
              >
                <span
                  style={{
                    backgroundColor: completed ? colors[i] : "transparent",
                  }}
                  className={
                    "mb-2 grid size-16 place-content-center rounded-full " +
                    (completed
                      ? "-rotate-12 border-4 border-double border-[#153f3c] text-[#153f3c]"
                      : "border-2 border-dashed text-muted-foreground")
                  }
                >
                  <Icon size={30} aria-hidden />
                </span>
                <strong className="text-sm">{r.name}</strong>
                <span className="text-xs">
                  {completed
                    ? "✓ " + r.badge
                    : counts[i] + " de " + r.stops.length + " visitas"}
                </span>
              </a>
            );
          })}
        </nav>
        <p className="mt-5 text-sm text-muted-foreground">
          {memory
            ? "Tu navegador bloqueó el guardado. El progreso se conserva solo mientras esta página esté abierta."
            : "Tu avance queda en este navegador. Si borras sus datos o cambias de dispositivo, perderás las marcas."}{" "}
          Las visitas las marcas tú. Los sellos son recuerdos digitales sin
          valor comercial.
        </p>
      </section>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {routes.map((r, i) => {
          const complete = counts[i] === r.stops.length;
          return (
            <section
              id={r.id}
              key={r.id}
              className="paper scroll-mt-6 overflow-hidden"
            >
              <header
                className="p-5 text-[#143836]"
                style={{ backgroundColor: colors[i] }}
              >
                <p className="mb-1 text-xs font-bold uppercase tracking-wide">
                  Ruta 0{i + 1} · {counts[i]} / {r.stops.length}
                </p>
                <h2 className="text-2xl font-bold">{r.name}</h2>
                <p className="mt-2 flex items-center gap-1 text-sm">
                  <Stamp size={16} />
                  {complete ? "¡Ganaste el sello!" : "Sello"} {r.badge}
                </p>
              </header>
              {support[r.id].map((ad, j) => (
                <p
                  key={j}
                  className="break-words bg-secondary px-5 py-3 text-sm"
                >
                  <strong>Publicidad</strong> · {ad}
                </p>
              ))}
              <ol className="divide-y px-5">
                {r.stops.map((s) => {
                  const marked = marks.includes(s.id);
                  return (
                    <li key={s.id} className="flex items-start gap-3 py-4">
                      <button
                        type="button"
                        className={
                          "grid size-11 shrink-0 place-content-center rounded-full border-2 " +
                          (marked
                            ? "border-[#0a655a] bg-[#0a655a] text-white"
                            : "border-dashed border-current hover:bg-secondary")
                        }
                        disabled={!ready}
                        aria-pressed={marked}
                        aria-label={
                          (marked ? "Quitar visita a " : "Marcar visita a ") +
                          s.place
                        }
                        onClick={() => change(s.id)}
                      >
                        {marked ? <Check size={21} /> : <Stamp size={20} />}
                      </button>
                      <div className="min-w-0">
                        <h3 className="text-lg leading-tight">{s.place}</h3>
                        <p className="my-1 text-sm text-muted-foreground">
                          {s.task}
                        </p>
                        <div className="flex flex-wrap items-center gap-4 text-sm">
                          <a
                            className="link-more"
                            href={mapUrl(s.address)}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <MapPin size={14} />
                            Cómo llegar
                          </a>
                          <a
                            href={s.source}
                            className="underline"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Ver referencia ↗
                          </a>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <a href="#avance" className="link-more m-5 mt-1 text-sm">
                Volver a mis sellos ↑
              </a>
            </section>
          );
        })}
      </div>
    </>
  );
}
