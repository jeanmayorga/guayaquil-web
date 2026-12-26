"use client";
import { community } from "@/lib/city/social";
import { Heart } from "lucide-react";
import { useSyncExternalStore, useMemo, useState } from "react";
import { track } from "@/components/analytics";
import { syncSaved } from "@/app/mis-planes/subscription";

const key = "guayaquil:planes";
function listen(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener("planes", fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener("planes", fn);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(key) || "[]";
  } catch {
    return "[]";
  }
}
function parse(text: string): string[] {
  try {
    const list = JSON.parse(text);
    if (Array.isArray(list)) return list.filter((s) => typeof s === "string");
  } catch {}
  return [];
}
export function useSaved() {
  const text = useSyncExternalStore(listen, snapshot, () => "[]");
  return useMemo(() => parse(text), [text]);
}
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
  function toggle() {
    const current = parse(snapshot());
    const next = saved ? current.filter((x) => x !== slug) : [slug, ...current];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event("planes"));
      setError("");
      track(saved ? "plan_remove" : "plan_save");
      if (
        !team &&
        !/^(pelicula|salacine|guia-monigotes|guia-fin-de-ano)-/.test(slug)
      )
        void community({ action: "save", item: slug, saved: !saved }).catch(
          () => {},
        );
      void syncSaved(next).catch(() =>
        setError("Revisa tus avisos en Mis planes."),
      );
    } catch {
      setError("Permite almacenar datos para guardar planes.");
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
