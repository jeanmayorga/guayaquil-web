import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ArrowUpRight, Maximize2 } from "lucide-react";
import { IntentLink as Link } from "@/components/IntentLink";
import type { PlaceCard } from "./explore";

export default function GuideMap({ places }: { places: PlaceCard[] }) {
  const panel = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const [selected, select] = useState("");

  function focusPlace(place: PlaceCard, index: number) {
    select(place.slug);
    map.current?.setView(place.point, 16);
    const row = list.current?.children[index] as HTMLElement | undefined;
    if (row && list.current) list.current.scrollTop = row.offsetTop;
  }

  useEffect(() => {
    if (!panel.current) return;
    const view = L.map(panel.current, { scrollWheelZoom: false });
    map.current = view;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(view);
    const bounds = L.latLngBounds(places.map((place) => place.point));
    view.fitBounds(bounds, { padding: [35, 35], maxZoom: 15 });
    const resize = new ResizeObserver(() => view.invalidateSize());
    resize.observe(panel.current);
    return () => {
      resize.disconnect();
      view.remove();
      map.current = null;
    };
  }, [places]);

  useEffect(() => {
    const view = map.current!;
    const pins = L.layerGroup().addTo(view);

    // En el centro varios sitios coinciden al alejarse. Un clic acerca el grupo.
    function draw() {
      pins.clearLayers();
      const groups: number[][] = [];
      places.forEach(({ point }, index) => {
        const pixel = view.project(point);
        const close = groups.find(
          ([first]) => pixel.distanceTo(view.project(places[first].point)) < 38,
        );
        if (close) close.push(index);
        else groups.push([index]);
      });
      for (const group of groups) {
        const index = group[0];
        const place = places[index];
        const cluster = group.length > 1;
        const title = cluster
          ? "Acercar a " + group.length + " lugares"
          : place.name;
        const marker = L.marker(place.point, {
          title,
          icon: L.divIcon({
            className: cluster
              ? "venue-pin cluster"
              : place.slug === selected
                ? "venue-pin chosen"
                : "venue-pin",
            html: cluster ? "+" + group.length : String(index + 1),
            iconSize: [34, 34],
          }),
        }).addTo(pins);
        marker.getElement()?.setAttribute("aria-label", title);
        marker.bindTooltip(title);
        marker.on("click", () => {
          if (cluster) view.setView(place.point, view.getZoom() + 2);
          else focusPlace(place, index);
        });
      }
    }
    draw();
    view.on("zoomend", draw);
    return () => {
      view.off("zoomend", draw);
      pins.remove();
    };
  }, [places, selected]);

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-[1.7fr_1fr]">
        <div className="relative isolate">
          <div
            ref={panel}
            aria-label="Mapa de lugares"
            className="z-0 h-72 rounded-2xl md:h-[28rem]"
          />
          <button
            aria-label="Ajustar mapa a los resultados"
            title="Ver todos los puntos"
            className="absolute right-3 top-3 grid size-11 place-items-center rounded-xl bg-card shadow"
            onClick={() => {
              select("");
              map.current?.fitBounds(
                places.map((p) => p.point),
                { padding: [35, 35], maxZoom: 15 },
              );
              if (list.current) list.current.scrollTop = 0;
            }}
          >
            <Maximize2 size={19} aria-hidden />
          </button>
        </div>
        <ol
          ref={list}
          aria-label="Lugares en el mapa"
          className="relative max-h-72 divide-y overflow-auto rounded-2xl border bg-card md:max-h-[28rem]"
        >
          {places.map((place, index) => (
            <li
              key={place.slug}
              className={
                "flex items-center gap-1 px-3 " +
                (selected === place.slug ? "bg-secondary" : "")
              }
            >
              <button
                className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left focus-visible:-outline-offset-2"
                aria-label={"Centrar mapa en " + place.name}
                aria-pressed={selected === place.slug}
                onClick={() => focusPlace(place, index)}
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#005d57] text-sm font-bold text-white">
                  {index + 1}
                </span>
                <span className="text-sm font-bold">
                  {place.name}
                  <span className="mt-1 block text-xs font-medium text-muted-foreground">
                    {place.zone} · {place.duration}
                  </span>
                </span>
              </button>
              <Link
                href={"/sobre-guayaquil/" + place.slug}
                className="sea inline-flex min-h-11 items-center gap-1 px-1 text-sm font-bold hover:underline"
                aria-label={"Ver ficha de " + place.name}
              >
                Ver <ArrowUpRight size={16} aria-hidden />
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Ubicaciones aproximadas. Selecciona un lugar para acercar el mapa o abre
        su ficha para ver cómo llegar.
      </p>
    </div>
  );
}
