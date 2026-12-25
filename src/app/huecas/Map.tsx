import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Stop } from "@/lib/local/food";
export default function FoodMap({ rows }: { rows: Stop[] }) {
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!node.current) return;
    const map = L.map(node.current, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    const bounds = L.latLngBounds([]);
    rows.forEach((r, i) => {
      if (!r.point) return;
      bounds.extend(r.point);
      const title = document.createElement("a");
      title.textContent = r.name + " · " + r.dish;
      title.href = "#" + r.id;
      const marker = L.marker(r.point, {
        title: r.name,
        icon: L.divIcon({
          className: "venue-pin",
          html: String(i + 1),
          iconSize: [34, 34],
        }),
      }).addTo(map);
      marker.bindPopup(title);
    });
    if (bounds.isValid())
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(node.current);
    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [rows]);
  return (
    <div
      ref={node}
      role="region"
      aria-label="Mapa de huecas"
      className="relative z-0 h-72 rounded-3xl md:h-96"
    />
  );
}
