"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { community } from "@/lib/city/social";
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
import { usePlansState } from "./store";
import { AccountPlans } from "./AccountPlans";
import type { EventCard } from "../events/types";

export function Plans({
  events,
  extras,
  related,
}: {
  events: EventCard[];
  extras: { id: string; follow?: string; href: string; name: string }[];
  related: Record<string, string[]>;
}) {
  const router = useRouter();
  const saved = useSaved();
  const { account, ready, busy: updating } = usePlansState();
  const [weekly, setWeekly] = useState(false);
  const [weeklyCinema, setWeeklyCinema] = useState(false);
  const venues = extras.filter(
    (i) => i.id.startsWith("salacine-") && saved.includes(i.id),
  );
  const [share, setShare] = useState("");
  const following = saved.filter((s) => s.startsWith("seguir-"));
  const places = extras.filter((i) => saved.includes(i.id));
  const teams = clubs.filter((c) => saved.includes(c.key));
  const rows = events.filter(
    (e) =>
      saved.includes(e.slug) ||
      followsMatch(e, saved) ||
      related[e.slug]?.some((f) => following.includes(f)),
  );
  const other = saved.filter(
    (s) =>
      !following.includes(s) &&
      !places.some((i) => i.id === s) &&
      !teams.some((c) => c.key === s) &&
      !rows.some((e) => e.slug === s),
  );
  const [active, setActive] = useState(false);
  const [news, setNews] = useState(false);
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    function check() {
      const local = settings();
      const cfg = local?.scope === account?.scope ? local : null;
      setActive(!!cfg);
      setNews(!!cfg?.news);
      setWeekly(!!cfg?.weekly);
      setWeeklyCinema(!!cfg?.weeklyCinema);
      setAvailable(supported() && Notification.permission !== "denied");
      if (!supported())
        setMessage("Los avisos no están disponibles en este navegador.");
      else if (
        Notification.permission === "denied" ||
        (cfg && Notification.permission !== "granted")
      )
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
  }, [account?.scope]);
  useEffect(() => {
    if (active && ready)
      void syncSaved(saved, account?.scope).catch(() =>
        setMessage(
          "No se actualizaron los favoritos. Vuelve a guardar tus avisos.",
        ),
      );
  }, [active, saved, ready, account?.scope]);
  async function change(stop = false) {
    setBusy(true);
    try {
      if (stop) await unsubscribe();
      else
        await subscribe(
          saved,
          news,
          weekly,
          weeklyCinema && !!venues.length,
          account?.scope,
        );
      setMessage(stop ? "Avisos desactivados." : "Preferencias guardadas.");
      track(stop ? "alerts_off" : "alerts_on", {
        cinema_weekly: Number(!stop && weeklyCinema && !!venues.length),
        cinema_saved: Number(
          saved.some(
            (s) => s.startsWith("pelicula-") || s.startsWith("salacine-"),
          ),
        ),
      });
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
  useEffect(() => {
    function showAlerts() {
      if (window.location.hash !== "#avisos") return;
      const section =
        document.querySelector<HTMLDetailsElement>("details#avisos");
      if (section) {
        section.open = true;
        section.scrollIntoView({ block: "start" });
      }
    }
    if (ready) showAlerts();
    window.addEventListener("hashchange", showAlerts);
    return () => window.removeEventListener("hashchange", showAlerts);
  }, [ready]);
  if (!ready) return <AccountPlans />;
  return (
    <>
      <AccountPlans />
      <details id="avisos" className="paper my-5 scroll-mt-24 px-5 py-4">
        <summary className="cursor-pointer font-bold">
          <Bell size={18} className="sea mr-2 inline-block" />
          Avisos {active ? "activados" : "de tus planes"}
        </summary>
        <div className="max-w-xl">
          <p className="my-2 text-sm text-muted-foreground">
            Al activar los avisos, el servidor recibe tus favoritos y
            seguimientos. Recibirás avisos de nuevas fechas de artistas,
            recintos, organizadores y equipos que sigues, cambios de horario y
            novedades de venta. También te avisaremos de la preventa y el
            estreno de las películas guardadas. Revisamos la agenda dos veces al
            día.
          </p>
          <label className="inline-flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={news}
              onChange={(e) => setNews(e.target.checked)}
            />
            También quiero nuevos conciertos y preventas
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={weekly}
              onChange={(e) => setWeekly(e.target.checked)}
            />
            Los jueves quiero el resumen del fin de semana
          </label>
          {(venues.length > 0 || weeklyCinema) && (
            <label className="mt-3 flex items-start gap-2 text-sm font-bold">
              <input
                className="mt-1"
                type="checkbox"
                checked={weeklyCinema && venues.length > 0}
                disabled={!venues.length}
                onChange={(e) => setWeeklyCinema(e.target.checked)}
              />
              <span>
                Los jueves quiero la cartelera de mis cines favoritos
                <span className="block font-normal text-muted-foreground">
                  {venues.length
                    ? venues.map((v) => v.name).join(" · ")
                    : "Guarda un cine para recibir el resumen."}
                </span>
              </span>
            </label>
          )}
          <p role="status" className="mt-2 text-sm">
            {message}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="pill"
            disabled={
              busy ||
              updating ||
              !available ||
              (!active && !weekly && !news && !saved.length)
            }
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
      </details>
      <div className="mb-7 flex flex-wrap gap-4">
        <Link className="pill" href="/armar-plan">
          Arma tu plan
        </Link>
        <Link className="chip" href="/descubrir?orden=personal">
          Para mí
        </Link>
        <Link className="chip" href="/descubrir?orden=popular">
          Más guardados
        </Link>
      </div>
      {!!following.length && (
        <section className="mb-7">
          <h2 className="mb-3 text-2xl">Siguiendo</h2>
          <div className="flex flex-wrap gap-3">
            {following.map((f) => (
              <div
                className="paper flex flex-wrap items-center gap-2 p-3 capitalize"
                key={f}
              >
                {extras.some((i) => i.follow === f) ? (
                  <Link
                    className="link-more"
                    href={extras.find((i) => i.follow === f)!.href}
                  >
                    {extras.find((i) => i.follow === f)!.name}
                  </Link>
                ) : (
                  f.slice(7).replaceAll("-", " ")
                )}
                <SavePlan team slug={f} name={f.slice(7)} />
              </div>
            ))}
          </div>
        </section>
      )}
      {!!places.length && (
        <section className="mb-7">
          <h2 className="mb-3 text-2xl">Guías, lugares y cine</h2>
          {places.map((p) => (
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-b py-3"
              key={p.id}
            >
              <Link className="link-more" href={p.href}>
                {p.name}
              </Link>
              <SavePlan slug={p.id} name={p.name} />
            </div>
          ))}
        </section>
      )}
      {!!rows.length && (
        <div className="mb-5">
          <button
            className="chip max-w-full !whitespace-normal"
            onClick={async () => {
              try {
                const stops = rows
                  .filter(
                    (e) => saved.includes(e.slug) && related["id:" + e.slug],
                  )
                  .slice(0, 10)
                  .map((e) => ({
                    id: related["id:" + e.slug][0],
                    at: related["id:" + e.slug][1].slice(11, 16),
                  }));
                if (!stops.length) {
                  setShare(
                    "Guarda un evento con fecha vigente para crear la votación.",
                  );
                  return;
                }
                const { id } = await community<{ id: string }>({
                  action: "create",
                  plan: {
                    date: related[
                      "id:" +
                        rows.find(
                          (e) =>
                            saved.includes(e.slug) && related["id:" + e.slug],
                        )!.slug
                    ][1].slice(0, 10),
                    people: 1,
                    budget: 0,
                    stops,
                    alternatives: true,
                  },
                });
                router.push("/armar-plan?lista=" + id);
              } catch (e) {
                setShare((e as Error).message);
              }
            }}
          >
            Votar por mis eventos (hasta 10)
          </button>
          <p role="status">{share}</p>
        </div>
      )}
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
          <Link className="pill mt-5" href="/eventos">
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
