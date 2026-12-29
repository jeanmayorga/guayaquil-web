"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { legs, segments, visits, type Trip } from "@/lib/city/monigotes-trip";
import { formatKm } from "@/lib/city/monigotes-walk";
import { monigotesPath, stopPath, type Stop } from "@/lib/city/monigotes";
import { domain } from "@/lib/urls";
import { reportUrl } from "@/lib/contact";
const key = "gye:monigotes:2026";
export function useVisits() {
  const [ids, set] = useState<string[]>([]);
  const [temporary, warn] = useState(false);
  useEffect(() => {
    try {
      set(visits(localStorage.getItem(key) || "[]"));
    } catch {
      warn(true);
    }
  }, []);
  function toggle(id: string) {
    const next = ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id];
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn(true);
    }
  }
  return { ids, toggle, temporary };
}
export function TripTools({
  trip,
  ids,
  finish = false,
  toolsOnly = false,
}: {
  trip: Trip;
  ids: string[];
  finish?: boolean;
  toolsOnly?: boolean;
}) {
  const [name, rename] = useState("");
  const { stops, minutes } = trip;
  const count = stops.filter((s) => ids.includes(s.id)).length;
  const first = stops[0].point.join(",");
  const share =
    domain + monigotesPath + (stops.length === 6 ? "?ruta=corta" : "");
  return (
    <section className="mb-3 space-y-2 text-sm">
      {!finish && (
        <>
          {" "}
          <div className="flex items-center gap-3">
            <strong aria-live="polite">
              {count} de {stops.length} visitadas
            </strong>
            <progress
              className="h-2 min-w-12 flex-1 accent-[#007469]"
              aria-label="Paradas visitadas"
              value={count}
              max={stops.length}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              className="chip"
              href={
                "https://wa.me/?text=" +
                encodeURIComponent(
                  "¿Hacemos la ruta de los monigotes gigantes? Mapa de " +
                    stops.length +
                    " paradas en Guayaquil " +
                    share,
                )
              }
            >
              Compartir ruta por WhatsApp
            </a>
            <button className="chip" onClick={() => download(trip, false)}>
              Descargar mapa
            </button>
          </div>
          <details className="paper p-3">
            <summary className="cursor-pointer font-bold">
              Google Maps · Cómo llegar y recorrer por tramos
            </summary>
            <p className="my-3">Para llegar a {stops[0].address}</p>
            <div className="flex flex-wrap gap-2">
              <a
                className="chip"
                href={
                  "https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=" +
                  first
                }
              >
                Transporte público
              </a>
              {["Parqueaderos", "Restaurantes", "Huecas"].map((q) => (
                <a
                  className="chip"
                  key={q}
                  href={
                    "https://www.google.com/maps/search/" +
                    q +
                    "/@" +
                    first +
                    ",16z"
                  }
                >
                  {q} cerca
                </a>
              ))}
            </div>
            <p className="my-3">
              Confirma disponibilidad y tarifas antes de salir. Para caminar,
              abre cada tramo al terminar el anterior. Google puede ajustar las
              calles.
            </p>
            <div className="flex flex-wrap gap-2">
              {segments(stops).map((l) => (
                <a className="chip" key={l.label} href={l.href}>
                  Paradas {l.label} ↗
                </a>
              ))}
            </div>
            <p className="mt-3">
              Calcula unos {minutes + 3 * stops.length} min si dedicas 3 min por
              parada a las fotos. Guarda el mapa en tu celular para consultarlo
              sin conexión.
            </p>
          </details>
        </>
      )}
      {!toolsOnly && count === stops.length && (
        <div className="paper space-y-3 p-4">
          <h2 className="text-xl font-bold">
            ¡Completaste las {count} paradas!
          </h2>
          <label className="block">
            Nombre para la historia (opcional)
            <input
              className="field-input mt-1"
              value={name}
              maxLength={28}
              onChange={(e) => rename(e.target.value)}
              placeholder="Tu nombre"
            />
          </label>
          <button
            className="chip"
            onClick={() => download(trip, true, name.trim())}
          >
            Descargar historia para Instagram
          </button>{" "}
          <Link className="link-more" href="/planes/fin-de-ano-2026">
            Más planes de fin de año →
          </Link>
        </div>
      )}
    </section>
  );
}
export function Visit({
  children,
  trip,
  stop,
  progress,
}: {
  trip: Trip;
  stop: Stop;
  progress: ReturnType<typeof useVisits>;
  children: React.ReactNode;
}) {
  const i = trip.stops.indexOf(stop),
    next = trip.stops[i + 1],
    km = legs(trip)[i];
  return (
    <div className="text-xs sm:text-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-2 border-b mb-2">
        <button
          className="min-h-11 font-semibold hover:underline aria-pressed:text-[var(--sea)]"
          aria-pressed={progress.ids.includes(stop.id)}
          onClick={() => progress.toggle(stop.id)}
        >
          {progress.ids.includes(stop.id)
            ? "✓ Visitada · Desmarcar"
            : "✓ Ya visité esta parada"}
        </button>
        {children}
      </div>
      {progress.temporary && (
        <p>El progreso solo se conserva en esta pestaña.</p>
      )}
      {next && (
        <p>
          Sigue <strong>{next.name}</strong> · {formatKm(km)} · unos{" "}
          {Math.ceil(km * 15)} min a pie
        </p>
      )}
    </div>
  );
}
export function Report({ stop }: { stop: Stop }) {
  return (
    <a
      className="link-more min-h-11 text-sm"
      href={reportUrl(
        stop.name + " · " + stop.address,
        domain + stopPath(stop),
      )}
    >
      Reportar ubicación incorrecta
    </a>
  );
}
function download({ path, stops, minutes }: Trip, story: boolean, name = "") {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#063e43";
  c.fillRect(0, 0, 1080, 1920);
  function line(s: string, y: number, size: number, color = "#fff") {
    c.fillStyle = color;
    c.font = "bold " + size + "px sans-serif";
    c.fillText(s, 64, y, 950);
  }
  line("GUAYAQUIL.APP   /   DICIEMBRE 2026", story ? 255 : 85, 34, "#85e4bd");
  line(
    story
      ? name
        ? "¡Lo logré, soy " + name + "!"
        : "¡Lo logré!"
      : "Monigotes gigantes",
    story ? 420 : 175,
    story ? 140 : 82,
  );
  line(
    story
      ? "Recorrí las " + stops.length + " paradas de los monigotes gigantes"
      : stops.length + " paradas  ·  " + minutes + " min a pie sin pausas",
    story ? 515 : 235,
    43,
  );
  const xs = path.map((p) => p[1]),
    ys = path.map((p) => p[0]);
  const scale = Math.min(
    880 / (Math.max(...xs) - Math.min(...xs)),
    (story ? 640 : 385) / (Math.max(...ys) - Math.min(...ys)),
  );
  const points = path.map(([y, x]) => [
    540 + (x - (Math.max(...xs) + Math.min(...xs)) / 2) * scale,
    (story ? 1000 : 490) -
      (y - (Math.max(...ys) + Math.min(...ys)) / 2) * scale,
  ]);
  c.strokeStyle = "#85e4bd";
  c.lineWidth = 9;
  c.lineJoin = "round";
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
  stops.forEach((s, i) => {
    const [x, y] = points[path.indexOf(s.point)];
    c.beginPath();
    c.arc(x, y, 17, 0, 2 * Math.PI);
    c.fillStyle = "#ffdf81";
    c.fill();
    c.fillStyle = "#063e43";
    c.textAlign = "center";
    c.font = "bold 21px sans-serif";
    c.fillText(String(i + 1), x, y + 7);
    c.textAlign = "left";
    if (!story) {
      line(i + 1 + ". " + s.name, 795 + i * 92, 36);
      line(s.address, 833 + i * 92, 30, "#85e4bd");
    }
  });
  line(
    story
      ? "Encuentra tu ruta en guayaquil.app"
      : "Norte ↑   ·   Esquema aproximado   ·   © OpenStreetMap contributors",
    story ? 1540 : 1860,
    story ? 48 : 30,
    "#ffdf81",
  );
  const a = document.createElement("a");
  a.download = story ? "mi-recorrido.png" : "mapa-monigotes.png";
  a.href = canvas.toDataURL();
  a.click();
}
