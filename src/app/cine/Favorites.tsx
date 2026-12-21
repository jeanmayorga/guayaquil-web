"use client";
import Link from "next/link";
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

export function FollowFilm({
  path,
  name,
  current = false,
}: {
  path: string;
  name: string;
  current?: boolean;
}) {
  const id = movieSave(path);
  const saved = useSaved();
  if (current) return <SavePlan slug={id} name={name} />;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SavePlan slug={id} name={name} />
      {saved.includes(id) ? (
        <Link className="link-more text-sm" href="/mis-planes#avisos">
          <Bell size={16} />
          Configurar avisos
        </Link>
      ) : (
        <span className="text-xs text-muted-foreground">
          Guárdala y activa avisos en Mis planes.
        </span>
      )}
    </div>
  );
}
export function FavoriteVenues({ venue }: { venue?: string }) {
  const saved = useSaved();
  if (venue)
    return (
      <div className="my-2 flex items-center gap-2">
        <SavePlan slug={cinemaSave(venue)} name={fullCinema(venue)} />
        <span className="text-xs text-muted-foreground">
          Dar prioridad a este cine
        </span>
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
