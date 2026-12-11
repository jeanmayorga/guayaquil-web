"use client";
import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed } from "lucide-react";
import { track } from "@/components/analytics";
import { heading, venue } from "../discover";
import { distance, position, type Point } from "../venues";
import type { EventCard } from "../types";
import { sessions } from "../sessions";
import { slugify } from "@/lib/utils";

export default function VenueMap({ rows }: { rows: EventCard[] }) {
  const el = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState<Point>();
  const [message, setMessage] = useState("");
  const [selected, choose] = useState("");
  const [area, setArea] = useState("");
  const groups = useMemo(() => {
    const items = new Map<string, EventCard[]>();
    for (const e of rows) {
      const id = slugify(venue(e));
      if (!items.has(id)) items.set(id, []);
      items.get(id)!.push(e);
    }
    return [...items]
      .map(([id, events]) => {
        const pos = position(events[0]);
        return {
          id,
          events,
          pos,
          km: near && pos ? distance(near, pos.point) : Infinity,
        };
      })
      .sort((a, b) => a.km - b.km);
  }, [rows, near]);
  const areas = [
    ...new Set(groups.flatMap((g) => (g.pos ? [g.pos.sector] : []))),
  ].sort();
  const sector = areas.includes(area) ? area : "";
  const visible = useMemo(
    () => groups.filter((g) => !sector || g.pos?.sector === sector),
    [groups, sector],
  );
  const chosen = visible.find((g) => g.id === selected);
  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, {
      scrollWheelZoom: false,
      attributionControl: true,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);
    const bounds = L.latLngBounds([]);
    for (const group of visible) if (group.pos) bounds.extend(group.pos.point);
    const markers = L.layerGroup().addTo(map);
    function renderPins() {
      markers.clearLayers();
      const clusters: { point: Point; items: typeof visible }[] = [];
      for (const item of visible) {
        if (!item.pos) continue;
        const point = item.pos.point,
          pixel = map.project(point);
        const found = clusters.find(
          (c) => map.project(c.point).distanceTo(pixel) < 50,
        );
        if (found) found.items.push(item);
        else clusters.push({ point, items: [item] });
      }
      for (const { point, items } of clusters) {
        const single = items.length === 1;
        const title = single
          ? venue(items[0].events[0])
          : "Acercar a " + items.length + " recintos";
        const count = items.reduce((sum, item) => sum + item.events.length, 0);
        const marker = L.marker(point, {
          title,
          alt: title,
          icon: L.divIcon({
            className:
              "venue-pin" +
              (single
                ? items[0].id === selected
                  ? " chosen"
                  : ""
                : " cluster"),
            html: String(count),
            iconSize: [34, 34],
          }),
        }).addTo(markers);
        marker
          .getElement()
          ?.setAttribute("aria-label", count + " eventos · " + title);
        const label = document.createElement("span");
        label.textContent = title;
        marker.bindTooltip(label).on("click", () => {
          if (single) choose(items[0].id);
          else map.setView(point, Math.min(19, map.getZoom() + 2));
        });
      }
    }
    if (chosen?.pos) map.setView(chosen.pos.point, 16);
    else if (bounds.isValid())
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
    else map.setView([-2.17, -79.89], 11);
    renderPins();
    map.on("zoomend", renderPins);
    return () => {
      map.remove();
    };
  }, [visible, chosen, selected]);
  function locate() {
    if (near) {
      setNear(undefined);
      setMessage("");
      return;
    }
    if (!navigator.geolocation) {
      setMessage("Tu navegador no permite usar la ubicación.");
      return;
    }
    setMessage("Buscando tu ubicación…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setNear([coords.latitude, coords.longitude]);
        setMessage(
          "Distancias en línea recta. Tu ubicación se queda en este dispositivo.",
        );
      },
      () => setMessage("No pudimos obtener tu ubicación. Elige un sector."),
      { timeout: 10000 },
    );
  }
  return (
    <section className="paper p-4" aria-label="Mapa de eventos">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <select
          className="field-input !w-auto max-w-full"
          value={sector}
          aria-label="Sector del mapa"
          onChange={(e) => {
            setArea(e.target.value);
            choose("");
          }}
        >
          <option value="">Todos los sectores</option>
          {areas.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <button className="chip" aria-pressed={!!near} onClick={locate}>
          <LocateFixed size={16} />
          Cerca de mí
        </button>
        {chosen && (
          <button className="link-more" onClick={() => choose("")}>
            Ver todos los recintos
          </button>
        )}
        <span role="status" className="text-sm">
          {message}
        </span>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
        <div
          ref={el}
          className="relative z-0 h-72 rounded-xl lg:h-[26rem]"
          aria-label="Ubicaciones aproximadas"
        />
        <div className="max-h-80 space-y-3 overflow-auto lg:max-h-[26rem]">
          {(chosen ? [chosen] : visible).map(({ id, pos, km, events }) => (
            <div key={id} className="border-b pb-3">
              <button
                className="text-left font-bold hover:underline"
                disabled={!pos}
                onClick={() => choose(id)}
              >
                {venue(events[0])}
              </button>
              <p className="text-sm text-muted-foreground">
                {pos?.sector || "Sin punto verificado"}
                {isFinite(km) ? " · " + km.toFixed(1) + " km" : ""}
              </p>
              {events.map((e) => (
                <Link
                  key={e.id}
                  className="sea mt-2 block text-sm font-semibold hover:underline"
                  data-plan=""
                  href={
                    "/events/" +
                    e.slug +
                    (sessions(e).length
                      ? "?funcion=" + encodeURIComponent(e.start_at)
                      : "")
                  }
                >
                  {heading(e.name)}
                </Link>
              ))}
              <a
                className="link-more mt-2 text-sm"
                href={
                  "https://www.google.com/maps/dir/?api=1&destination=" +
                  encodeURIComponent(events[0].location_name)
                }
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track("agenda_directions")}
              >
                Cómo llegar ↗
              </a>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Los puntos indican cuántos eventos hay por zona. Acércate para ver cada
        recinto. La ubicación es aproximada. Los recintos sin coordenadas se
        pueden consultar en la lista.
      </p>
    </section>
  );
}
