import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Maximize2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Point } from "../../events/venues";
import type { Stop } from "@/lib/city/monigotes";

// Mantén los números legibles en la vista general. Una línea une cada
// etiqueta desplazada con el punto real de la cuadra.
function pinPosition(view: L.Map, point: Point, used: L.Point[]) {
  const center = view.project(point);
  const pixel = view.latLngToContainerPoint(point);
  const size = view.getSize();
  if (pixel.x < 0 || pixel.y < 0 || pixel.x > size.x || pixel.y > size.y)
    return L.latLng(point);
  for (let radius = 0; radius <= 112; radius += 8) {
    for (let angle = 0; angle < 2 * Math.PI; angle += Math.PI / 8) {
      const candidate = center.add([
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
      ]);
      // Los números desplazados deben quedar dentro del mapa, lejos de los controles.
      const pos = pixel.add(candidate.subtract(center));
      if (
        pos.x < 20 ||
        pos.x > size.x - 20 ||
        pos.y < 20 ||
        pos.y > size.y - 36 ||
        (pos.x < 65 && pos.y < 96) ||
        (pos.x > size.x - 72 && pos.y < 72)
      )
        continue;
      if (used.every((p) => candidate.distanceTo(p) >= 34)) {
        used.push(candidate);
        return view.unproject(candidate);
      }
      if (radius === 0) break;
    }
  }
  return L.latLng(point);
}

type Props = {
  expanded: boolean;
  stops: Stop[];
  ordered: Stop[];
  path: Point[];
  selected?: Stop;
  choose: (stop: Stop) => void;
  origin?: Point;
  visited: string[];
};
export default function RouteMap({
  expanded,
  stops,
  ordered,
  path,
  selected,
  choose,
  origin,
  visited,
}: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const [tilesFailed, fail] = useState(false);
  const [reset, redraw] = useState(0);
  useEffect(() => {
    if (!panel.current) return;
    const view = L.map(panel.current, {
      scrollWheelZoom: false,
      zoomSnap: 0.25,
      minZoom: 12,
      maxZoom: 19,
      attributionControl: false,
    });
    L.control.attribution({ prefix: false }).addTo(view);
    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      },
    ).addTo(view);
    tiles.on("load", () =>
      fail(
        !Array.from(
          panel.current?.querySelectorAll<HTMLImageElement>(
            ".leaflet-tile-loaded",
          ) ?? [],
        ).some((img) => img.naturalWidth > 0),
      ),
    );
    const resize = new ResizeObserver(() => {
      view.invalidateSize({ pan: false });
      redraw((n) => n + 1);
    });
    resize.observe(panel.current);
    map.current = view;
    return () => {
      resize.disconnect();
      view.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    const view = map.current!;
    const bounds = L.latLngBounds([...path, ...stops.map((s) => s.point)]);
    view.fitBounds(bounds, {
      paddingTopLeft: [36, 64],
      paddingBottomRight: [36, 50],
      maxZoom: 17.5,
      animate: false,
    });
  }, [stops, path, selected, reset]);
  useEffect(() => {
    const view = map.current!;
    const layer = L.layerGroup().addTo(view);
    if (path.length > 1) {
      L.polyline(path, { color: "white", weight: 9, interactive: false }).addTo(
        layer,
      );
      L.polyline(path, {
        color: "#00796e",
        weight: 5,
        interactive: false,
      }).addTo(layer);
    }
    if (origin) {
      L.circleMarker(origin, {
        radius: 7,
        color: "white",
        weight: 3,
        fillColor: "#176edd",
        fillOpacity: 1,
      })
        .bindTooltip("Tu ubicación")
        .addTo(layer);
    }
    return () => {
      layer.remove();
    };
  }, [path, origin]);
  useEffect(() => {
    const view = map.current!;
    const pins = L.layerGroup().addTo(view);
    function draw() {
      pins.clearLayers();
      const used: L.Point[] = [];
      for (const stop of stops) {
        const title = stop.name + " · " + stop.address;
        const pos = pinPosition(view, stop.point, used);
        if (pos.distanceTo(stop.point) > 1) {
          L.polyline([stop.point, pos], {
            weight: 2,
            color: "#093745",
            interactive: false,
          }).addTo(pins);
          L.circleMarker(stop.point, {
            radius: 2,
            color: "#093745",
            interactive: false,
          }).addTo(pins);
        }
        const marker = L.marker(pos, {
          title,
          icon: L.divIcon({
            className:
              "venue-pin" + (stop === (selected ?? stops[0]) ? " chosen" : ""),
            html: visited.includes(stop.id)
              ? "✓"
              : String(ordered.indexOf(stop) + 1),
            iconSize: [32, 32],
          }),
        }).addTo(pins);
        marker.getElement()?.setAttribute("aria-label", "Ver " + title);
        marker.bindTooltip(stop.name, { direction: "top", offset: [0, -14] });
        marker.on("click", () => choose(stop));
      }
    }
    draw();
    view.on("moveend", draw);
    return () => {
      view.off("moveend", draw);
      pins.remove();
    };
  }, [stops, ordered, selected, choose, visited, reset]);
  return (
    <div
      className={`relative isolate flex flex-col overflow-hidden rounded-2xl border ${expanded ? "h-[clamp(300px,calc(100svh-27rem),550px)]" : "h-[clamp(245px,30svh,420px)]"} lg:h-auto lg:min-h-[510px]`}
    >
      <div
        ref={panel}
        role="region"
        aria-label="Mapa de los monigotes"
        className="z-0 flex-1 [&_.leaflet-tile-pane]:saturate-[.35] [&_.leaflet-tile-pane]:opacity-75"
      />
      <button
        type="button"
        className="absolute right-2 top-2 grid size-11 place-items-center rounded-xl bg-card shadow hover:text-[var(--sea)]"
        aria-label="Ajustar mapa a todas las paradas visibles"
        title="Ver todas las paradas visibles"
        onClick={() => redraw((n) => n + 1)}
      >
        <Maximize2 size={19} aria-hidden />
      </button>
      {tilesFailed && (
        <p
          role="status"
          className="absolute bottom-5 left-2 right-2 rounded-lg bg-card p-2 text-sm"
        >
          No cargaron las calles. Usa «Cómo llegar» en la lista.
        </p>
      )}
    </div>
  );
}
