"use client";
import { community } from "@/lib/city/social";
import { Heart } from "lucide-react";
import { useState } from "react";
import { track } from "@/components/analytics";
import { syncSaved } from "@/app/mis-planes/subscription";

import { usePlansState, togglePlan, useSaved } from "@/app/mis-planes/store";
export { useSaved };

export function SavePlan({
  slug,
  name,
  compact = false,
  team = false,
  detail,
}: {
  slug: string;
  name: string;
  compact?: boolean;
  team?: boolean;
  detail?: "primary" | "secondary";
}) {
  const saved = useSaved().includes(slug);
  const [error, setError] = useState("");
  const { ready, busy, account } = usePlansState();
  async function toggle() {
    try {
      setError("");
      const next = await togglePlan(slug, saved);
      track(saved ? "plan_remove" : "plan_save");
      if (
        !team &&
        !/^(pelicula|salacine|guia-monigotes|guia-fin-de-ano)-/.test(slug)
      )
        void community({ action: "save", item: slug, saved: !saved }).catch(
          () => {},
        );
      void syncSaved(next, account?.scope).catch(() =>
        setError("Revisa tus avisos en Mis planes."),
      );
    } catch (err) {
      setError((err as Error).message);
    }
  }
  return (
    <>
      <button
        aria-label={
          (team
            ? saved
              ? "Dejar de seguir a "
              : "Seguir a "
            : saved
              ? "Quitar de Mis planes: "
              : "Guardar en Mis planes: ") + name
        }
        aria-pressed={saved}
        onClick={toggle}
        disabled={busy || !ready}
        className={
          compact
            ? "absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-white text-[#0b303c] shadow-md hover:scale-105"
            : detail === "primary"
              ? "pill min-h-12 flex-1 px-3 text-center aria-pressed:bg-secondary aria-pressed:text-[var(--sea)]"
              : detail === "secondary"
                ? "chip min-h-12 min-w-12 justify-center"
                : "chip"
        }
      >
        <Heart
          size={19}
          fill={saved ? "currentColor" : "none"}
          className={saved && compact ? "text-[#b42a42]" : ""}
          aria-hidden
        />
        {!compact && (
          <span
            className={
              detail === "secondary"
                ? "max-[460px]:sr-only md:max-lg:sr-only"
                : undefined
            }
          >
            {detail === "primary"
              ? saved
                ? "En Mis planes"
                : "Guardar en Mis planes"
              : team
                ? saved
                  ? "Siguiendo"
                  : "Seguir"
                : saved
                  ? "Guardado"
                  : "Guardar"}
          </span>
        )}
      </button>
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
    </>
  );
}
