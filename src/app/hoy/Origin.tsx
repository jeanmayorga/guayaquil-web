"use client";
import { useState } from "react";
import { LocateFixed } from "lucide-react";
import { sectors } from "@/lib/city/locations";
import { cinemaName } from "@/lib/city/cinema-links";
import type { Point } from "../events/venues";
import { track } from "@/components/analytics";

export type Origin = { name: string; point: Point };
export function area(name: string): Origin | undefined {
  return Object.hasOwn(sectors, name)
    ? { name, point: sectors[name] }
    : undefined;
}
export function OriginPicker({
  origin,
  onChange,
}: {
  origin?: Origin;
  onChange: (v: Origin | undefined) => void;
}) {
  const [status, setStatus] = useState("");
  function locate() {
    const fail = () =>
      setStatus("No pudimos obtener tu ubicación. Elige un sector.");
    if (!navigator.geolocation) return fail();
    setStatus("Ubicando…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setStatus("");
        onChange({
          name: "Mi ubicación",
          point: [coords.latitude, coords.longitude],
        });
        track("nearby_location");
      },
      fail,
      { maximumAge: 60000, timeout: 10000 },
    );
  }
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="chip justify-center"
          disabled={status === "Ubicando…"}
          onClick={locate}
        >
          <LocateFixed size={16} />
          Usar mi ubicación
        </button>
        <select
          className="field-input !min-h-10 !w-auto flex-[1_1_155px]"
          aria-label="Sector de referencia"
          disabled={status === "Ubicando…"}
          value={origin?.name ?? ""}
          onChange={(e) => {
            setStatus("");
            onChange(area(e.target.value));
          }}
        >
          <option value="">Elegir sector</option>
          {origin?.name === "Mi ubicación" && (
            <option value="Mi ubicación">Mi ubicación</option>
          )}
          {Object.keys(sectors)
            .sort((a, b) => a.localeCompare(b, "es"))
            .map((n) => (
              <option key={n} value={n}>
                {cinemaName(n)}
              </option>
            ))}
        </select>
      </div>
      <p className="mt-2 text-xs text-muted-foreground" role="status">
        {status ||
          "Distancias en línea recta. Tu ubicación se usa solo en este dispositivo."}
      </p>
    </div>
  );
}
