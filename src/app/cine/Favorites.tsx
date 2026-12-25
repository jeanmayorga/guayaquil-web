"use client";
import Link from "next/link";
import { track } from "@/components/analytics";
import { Bell } from "lucide-react";
import { SavePlan, useSaved } from "../events/components/SavePlan";
import {
  movieSave,
  cinemaSave,
  suggestions,
  type Suggestion,
} from "@/lib/city/movie-favorites";
import { fullCinema } from "@/lib/city/cinema-links";
import { cinemaPages } from "@/lib/city/cinema-venues";

function AlertLink({ venue = false }: { venue?: boolean }) {
  return (
    <Link
      className="link-more min-h-10 text-sm"
      href="/mis-planes#avisos"
      prefetch={false}
      onClick={() =>
        track("cine_alert_settings", { source: venue ? "cine" : "pelicula" })
      }
    >
      <Bell size={16} aria-hidden />
      {venue ? "Configurar resumen de los jueves" : "Configurar avisos"}
    </Link>
  );
}

export function FollowFilm({
  path,
  name,
  current = false,
  compact = false,
}: {
  path: string;
  name: string;
  current?: boolean;
  compact?: boolean;
}) {
  const id = movieSave(path);
  const saved = useSaved().includes(id);
  // Los enlaces de emergencia con parámetros no representan una película estable.
  if (!/^\/cine\/[a-z0-9-]+$/.test(path)) return null;
  return (
    <div
      className={
        "flex flex-wrap items-center gap-x-3 gap-y-1 " +
        (current ? "justify-end" : "")
      }
    >
      <SavePlan slug={id} name={name} />
      {saved ? (
        <AlertLink />
      ) : (
        !current &&
        !compact && (
          <span className="text-sm text-muted-foreground">
            Guárdala para recibir avisos de preventa y estreno si los activas en
            Mis planes.
          </span>
        )
      )}
    </div>
  );
}

export function FavoriteVenues({ venue }: { venue?: string }) {
  const saved = useSaved();
  if (venue)
    return (
      <div className="my-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <SavePlan slug={cinemaSave(venue)} name={fullCinema(venue)} />
        {saved.includes(cinemaSave(venue)) ? (
          <AlertLink venue />
        ) : (
          <span className="text-sm text-muted-foreground">
            Guarda este cine para verlo primero y elegir si quieres su cartelera
            semanal.
          </span>
        )}
      </div>
    );
  const cinemas = cinemaPages.filter(
    (p) => p.venue && saved.includes(cinemaSave(p.venue)),
  );
  return cinemas.length ? (
    <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
      <strong>Mis cines</strong>
      {cinemas.map((c) => (
        <Link href={c.path} key={c.path} className="chip">
          {c.name}
        </Link>
      ))}
      <AlertLink venue />
    </div>
  ) : null;
}
export function Related({
  items,
  current,
}: {
  items: Suggestion[];
  current?: Suggestion;
}) {
  const saved = useSaved();
  const films = suggestions(items, saved, current);
  if (!films.length) return null;
  return (
    <section className="mt-5">
      <h2 className="mb-3 text-xl font-extrabold">
        {current ? "También en cartelera" : "Según tus favoritos"}
      </h2>
      <div className="grid gap-2 sm:grid-cols-3">
        {films.map((f) => (
          <Link
            href={f.path}
            className="paper p-3 hover:border-[var(--sea)]"
            key={f.path}
            prefetch={false}
          >
            <b>{f.name} →</b>
            <span className="mt-1 block text-sm text-muted-foreground">
              {f.venue ? fullCinema(f.venue) : f.genre}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
