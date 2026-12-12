"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Bell, Heart } from "lucide-react";
import { SavePlan, useSaved } from "../events/components/SavePlan";
import { clubs, followsMatch } from "../futbol/clubs";
import { Cards } from "../events/components/EventItem";
import { track } from "@/components/analytics";
import {
  settings,
  supported,
  subscribe,
  unsubscribe,
  syncSaved,
} from "./subscription";
import type { EventCard } from "../events/types";

export function Plans({ events }: { events: EventCard[] }) {
  const saved = useSaved();
  const teams = clubs.filter((c) => saved.includes(c.key));
  const rows = events.filter(
    (e) => saved.includes(e.slug) || followsMatch(e, saved),
  );
  const other = saved.filter(
    (s) => !teams.some((c) => c.key === s) && !rows.some((e) => e.slug === s),
  );
  const [active, setActive] = useState(false);
  const [news, setNews] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    function check() {
      const cfg = settings();
      setActive(!!cfg);
      setNews(!!cfg?.news);
      if (!supported())
        setMessage(
          "Este navegador no admite avisos. Puedes añadir tus planes al calendario desde cada ficha.",
        );
      else if (cfg && Notification.permission !== "granted")
        setMessage(
          "Permite las notificaciones en tu navegador para volver a recibir avisos.",
        );
    }
    check();
    window.addEventListener("avisos", check);
    window.addEventListener("storage", check);
    return () => {
      window.removeEventListener("avisos", check);
      window.removeEventListener("storage", check);
    };
  }, []);
  useEffect(() => {
    if (active)
      void syncSaved(saved).catch(() =>
        setMessage(
          "No se actualizaron los favoritos. Vuelve a guardar tus avisos.",
        ),
      );
  }, [active, saved]);
  async function change(stop = false) {
    setBusy(true);
    try {
      if (stop) await unsubscribe();
      else await subscribe(saved, news);
      setMessage(stop ? "Avisos desactivados." : "Preferencias guardadas.");
      track(stop ? "alerts_off" : "alerts_on");
    } catch (err) {
      setMessage(
        err instanceof Error && err.name === "Error"
          ? err.message
          : "No se pudo completar el cambio. Revisa los permisos e inténtalo de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section
        id="avisos"
        className="paper my-8 flex flex-wrap items-center justify-between gap-4 p-5 md:p-7"
      >
        <div className="max-w-xl">
          <h2 className="flex items-center gap-2 text-xl">
            <Bell size={20} className="sea" />
            Avisos {active ? "activados" : "de tus planes"}
          </h2>
          <p className="my-2 text-sm text-muted-foreground">
            Si activas los avisos compartiremos tus favoritos y equipos con el
            servidor. Te avisaremos de nuevos partidos en Guayaquil de los
            equipos que sigues, cambios de fecha y novedades de venta. Revisamos
            la agenda dos veces al día.
          </p>
          <label className="inline-flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={news}
              onChange={(e) => setNews(e.target.checked)}
            />
            También quiero nuevos conciertos y preventas
          </label>
          <p role="status" className="mt-2 text-sm">
            {message}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="pill"
            disabled={busy || (!active && !news && !saved.length)}
            onClick={() => change()}
          >
            {active ? "Guardar preferencias" : "Activar avisos"}
          </button>
          {active && (
            <button
              className="chip"
              disabled={busy}
              onClick={() => change(true)}
            >
              Desactivar avisos
            </button>
          )}
        </div>
      </section>
      <section className="mb-8">
        <h2 className="mb-3 text-xl">Mis equipos</h2>
        <div className="flex flex-wrap gap-3">
          {clubs.map((club) => (
            <div
              className="flex flex-wrap items-center gap-3 rounded-2xl border p-3"
              key={club.key}
            >
              <Link
                className="font-bold hover:underline"
                href={"/futbol/" + club.slug}
              >
                {club.team}
              </Link>
              <SavePlan slug={club.key} name={club.team} team />
            </div>
          ))}
          <Link href="/futbol" className="link-more">
            Ver fútbol en Guayaquil
          </Link>
        </div>
        {!!teams.length && !rows.some((e) => followsMatch(e, saved)) && (
          <p className="mt-3 text-sm text-muted-foreground">
            Aquí aparecerán los próximos partidos en la ciudad de los equipos
            que sigues.
          </p>
        )}
      </section>
      {!saved.length ? (
        <div className="my-16 text-center">
          <Heart className="sea mx-auto mb-4" />
          <h2 className="text-2xl">¿Qué te gustaría hacer?</h2>
          <p className="mt-2 text-muted-foreground">
            Toca el corazón de un evento para verlo aquí.
          </p>
          <Link className="pill mt-5" href="/events">
            Explorar eventos
          </Link>
        </div>
      ) : (
        <Cards rows={rows} />
      )}
      {!!other.length && (
        <section className="mt-8">
          <h2 className="text-xl">Fuera de la agenda actual</h2>
          {other.map((slug) => (
            <div className="flex flex-wrap items-center gap-2 py-2" key={slug}>
              <span className="flex-1 break-words">
                {slug.split("-").slice(1).join(" ")}
              </span>
              <SavePlan name={slug} slug={slug} />
            </div>
          ))}
        </section>
      )}
    </>
  );
}
