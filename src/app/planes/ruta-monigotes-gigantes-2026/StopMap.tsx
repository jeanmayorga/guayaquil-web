"use client";

import { Slot } from "@/app/publicidad/monigotes/Slot";
import { TripTools, Visit, Report, useVisits } from "./Trip";
import { Community } from "./Community";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ArrowRight,
  Camera,
  ChevronRight,
  Award,
  Check,
  Ellipsis,
  List,
  Trophy,
  LocateFixed,
  Map,
  MapPin,
  MessageCircle,
  Navigation,
  Search,
} from "lucide-react";
import { PhotoCredit, PressPhoto } from "@/components/PressPhoto";
import { track } from "@/components/analytics";
import { distance, type Point } from "../../events/venues";
import { closest, formatKm, walk } from "@/lib/city/monigotes-walk";
import {
  directions,
  findStops,
  monigotesPath,
  monigotesStops,
  stopPath,
  type Stop,
  type Photo,
} from "@/lib/city/monigotes";

const RouteMap = dynamic(() => import("./RouteMap"), {
  ssr: false,
  loading: () => (
    <div
      className="grid h-[clamp(245px,30svh,420px)] place-items-center rounded-2xl bg-accent lg:h-auto lg:min-h-[510px]"
      role="status"
    >
      Cargando mapa…
    </div>
  ),
});

function Actions({ stop }: { stop: Stop }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Directions stop={stop} />
      <Share stop={stop} />
    </div>
  );
}
function Directions({ stop }: { stop: Stop }) {
  return (
    <a
      className="pill justify-center min-h-11 flex-1 !px-2 !text-sm whitespace-nowrap"
      href={directions(stop)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={"Cómo llegar a " + stop.name + " en Google Maps"}
      onClick={() => track("monigote_maps", { parada: stop.id })}
    >
      <Navigation size={16} aria-hidden /> Cómo llegar
    </a>
  );
}
function Share({ stop }: { stop: Stop }) {
  const message =
    stop.name +
    " · " +
    stop.address +
    ", Guayaquil\nhttps://www.guayaquil.app" +
    stopPath(stop);
  return (
    <a
      className="sea flex items-center gap-1 min-h-11 font-semibold hover:underline"
      href={"https://wa.me/?text=" + encodeURIComponent(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={"Compartir " + stop.name + " por WhatsApp"}
      onClick={() => track("monigote_share", { parada: stop.id })}
    >
      <MessageCircle size={17} aria-hidden /> WhatsApp
    </a>
  );
}

function Gallery({
  stops,
  choose,
}: {
  stops: Stop[];
  choose: (s: Stop) => void;
}) {
  const photos = stops.flatMap((stop) =>
    (stop.photos ?? []).map((photo) => ({ stop, photo })),
  );
  const withPhotos = stops.filter((stop) => stop.photos?.length).length;
  if (!photos.length)
    return (
      <div className="paper p-5">
        Aún no hay fotos verificadas para esta búsqueda.{" "}
        <button className="link-more min-h-11" onClick={() => choose(stops[0])}>
          Ver en el mapa
        </button>
      </div>
    );
  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">
        {photos.length === 1 ? "1 foto" : photos.length + " fotos"} de{" "}
        {withPhotos === 1 ? "1 parada" : withPhotos + " paradas"}
      </p>
      <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map(({ stop, photo }) => (
          <article key={photo.src} className="paper overflow-hidden">
            <button
              type="button"
              onClick={() => choose(stop)}
              className="group block w-full text-left"
              aria-label={"Ver " + photo.label + " en el mapa"}
            >
              <div className="relative aspect-[3/2] overflow-hidden">
                <PressPhoto photo={photo} />
                <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-[#062e39] px-3 py-2 text-sm font-bold text-white group-hover:underline">
                  <MapPin size={15} aria-hidden /> Ver en mapa
                </span>
              </div>
              <div className="px-4 pt-4">
                <h3 className="text-xl font-extrabold">{photo.label}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {stop.address}
                </p>
              </div>
            </button>
            <div className="px-4 pb-4">
              <p className="mb-2 text-sm text-muted-foreground">
                Foto de <PhotoCredit photo={photo} />
              </p>
              <Actions stop={stop} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

const artwork: Record<string, string> = {
  jorgito: "0% 0%",
  "street-fighter": "50% 0%",
  roblox: "100% 0%",
  coyote: "0% 100%",
  koopa: "50% 100%",
};
function Thumbnail({
  stop,
  number,
  visited,
}: {
  stop: Stop;
  number: number;
  visited: boolean;
}) {
  const photo = stop.photos?.[0];
  const [failed, fail] = useState(false);
  const illustrated = !photo || failed;
  const label = illustrated ? "Ilustración" : photo.workshop ? "Taller" : "";
  return (
    <span className="relative size-[76px] shrink-0 sm:size-20">
      <span className="absolute inset-0 overflow-hidden rounded-xl bg-accent">
        {illustrated ? (
          <span
            className="block size-full"
            role="img"
            aria-label={"Ilustración de referencia · " + stop.name}
            style={{
              backgroundImage: "url(/monigotes-ilustraciones.webp)",
              backgroundSize: "300% 200%",
              backgroundPosition: artwork[stop.id] ?? "100% 100%",
            }}
          />
        ) : (
          <Image
            unoptimized
            fill
            className="object-cover"
            src={photo.thumbnail || photo.src}
            alt={photo.label + " · " + photo.credit}
            onError={() => fail(true)}
          />
        )}
        {label && (
          <span className="absolute inset-x-0 bottom-0 bg-black/75 py-0.5 text-center text-[10px] font-bold text-white">
            {label}
          </span>
        )}
      </span>
      <span className="absolute -left-1.5 -top-1.5 grid size-7 place-items-center rounded-full border-2 border-card bg-[#005d57] text-xs font-bold text-white">
        {visited ? (
          <>
            <Check size={15} />
            <span className="sr-only">Visitada</span>
          </>
        ) : (
          number
        )}
      </span>
    </span>
  );
}
function StopImage({ photo }: { photo: Photo }) {
  return (
    <a
      className="relative block size-24 shrink-0 overflow-hidden rounded-xl sm:size-32 lg:h-[clamp(180px,23svh,265px)] lg:w-full"
      href={photo.src}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={"Ampliar foto de " + photo.label}
    >
      <PressPhoto photo={photo} />
      <span className="absolute bottom-1 right-1 flex items-center gap-1 rounded-lg bg-black/70 px-1.5 py-1 text-xs font-semibold text-white">
        <Camera size={14} aria-hidden />
        {photo.workshop ? "Taller" : ""}
      </span>
    </a>
  );
}

export function StopMap({
  initial,
  query,
  photos,
  compact,
}: {
  initial?: string;
  query: string;
  photos: boolean;
  compact: boolean;
}) {
  const progress = useVisits();
  type View = "mapa" | "paradas" | "fotos" | "mas";
  const [view, display] = useState<View>(photos ? "fotos" : "mapa");
  const [collapsed, collapse] = useState(false);
  const [short, setShort] = useState(compact);
  const [selected, select] = useState(initial);
  const [q, search] = useState(query);
  const [origin, locate] = useState<Point>();
  const [start, setStart] = useState<string>();
  const [tracking, follow] = useState(false);
  const [notice, tell] = useState("");
  const [reward, celebrate] = useState("");
  const panel = useRef<HTMLElement>(null);
  const touch = useRef<number[]>([]);
  const route = useMemo(() => walk(short, start), [short, start]);
  const stops = route.stops;
  const current = stops.find((s) => s.id === selected) ?? stops[0];
  const index = stops.indexOf(current);
  const results = findStops(q);
  const list = q.trim() ? results.stops : stops;
  const visited = stops.filter((s) => progress.ids.includes(s.id)).length;
  const complete = visited === stops.length;
  const open = useCallback(
    (tab: View, id?: string, compact = short) => {
      const params = new URLSearchParams();
      if (compact) params.set("ruta", "corta");
      if (tab === "fotos") params.set("vista", "fotos");
      if (id) params.set("parada", id);
      history.replaceState(
        history.state,
        "",
        monigotesPath + (params.size ? "?" + params : ""),
      );
      collapse(false);
      display(tab);
      select(id);
      celebrate("");
      if (tab === "fotos") track("monigote_photos");
      if (tab !== "mapa") {
        follow(false);
        locate(undefined);
        tell("");
      }
      search("");
      requestAnimationFrame(() =>
        panel.current?.scrollIntoView({ block: "start" }),
      );
    },
    [short],
  );
  const choose = useCallback(
    (stop: Stop) => {
      const expand = short && !stops.includes(stop);
      if (expand) {
        follow(false);
        locate(undefined);
        setShort(false);
        setStart(undefined);
      }
      search("");
      open("mapa", stop.id, short && !expand);
      track("monigote_stop", { parada: stop.id });
    },
    [short, stops, open],
  );
  useEffect(() => {
    if (!tracking) return;
    let active = true,
      first = true;
    function error() {
      if (!active) return;
      follow(false);
      locate(undefined);
      tell("No pudimos localizarte. Puedes elegir una parada en el mapa.");
    }
    if (!navigator.geolocation) {
      error();
      return;
    }
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (!active) return;
        const point: Point = [coords.latitude, coords.longitude];
        locate(point);
        if (first) {
          first = false;
          const stop = closest(walk(short).stops, point);
          setStart(stop.id);
          open("mapa", stop.id);
          track("monigote_nearby");
        }
      },
      error,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
    return () => {
      active = false;
      navigator.geolocation.clearWatch(watch);
    };
    // Keep the starting stop fixed while the position moves.
  }, [tracking, short, open]);
  function gps() {
    tell("");
    locate(undefined);
    follow(!tracking);
  }
  function mark(id: string) {
    const total = progress.ids.length + 1;
    celebrate(
      progress.ids.includes(id)
        ? ""
        : [3, 6, 11].includes(total)
          ? "¡Medalla de " + total + " paradas!"
          : "¡Sumaste un sello al pasaporte!",
    );
    progress.toggle(id);
  }
  const options = (
    <div className="flex rounded-full bg-secondary p-1 text-xs sm:text-sm">
      {[false, true].map((value) => {
        const trip = walk(value);
        return (
          <button
            key={String(value)}
            className="min-h-10 whitespace-nowrap rounded-full px-2 aria-pressed:bg-card aria-pressed:shadow-sm aria-pressed:text-[var(--sea)]"
            aria-pressed={short === value}
            onClick={() => {
              follow(false);
              locate(undefined);
              tell("");
              search("");
              celebrate("");
              collapse(false);
              setShort(value);
              setStart(undefined);
              select(undefined);
              track("monigote_route", { tipo: value ? "corta" : "completa" });
              history.replaceState(
                history.state,
                "",
                monigotesPath + (value ? "?ruta=corta" : ""),
              );
            }}
          >
            <strong className="block">
              {value ? "Corta" : "Completa"} · {trip.stops.length}
            </strong>
          </button>
        );
      })}
    </div>
  );
  function showPassport() {
    search("");
    open("paradas", current.id);
    requestAnimationFrame(() =>
      document.getElementById("pasaporte")?.scrollIntoView({ block: "center" }),
    );
  }
  const passport = (
    <div id="pasaporte" className="paper space-y-3 p-4">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Trophy size={20} /> Mi pasaporte · {progress.ids.length}/11
      </h2>
      <div className="grid grid-cols-6 gap-2 max-w-md">
        {monigotesStops.map((s, i) => (
          <button
            key={s.id}
            onClick={() => choose(s)}
            title={s.name}
            aria-label={
              s.name +
              (progress.ids.includes(s.id) ? ", visitada" : ", pendiente")
            }
            className={
              "grid aspect-square min-h-10 place-items-center rounded-full border-2 font-bold " +
              (progress.ids.includes(s.id)
                ? "border-teal-700 bg-teal-700 text-white"
                : "border-dashed text-muted-foreground")
            }
          >
            {progress.ids.includes(s.id) ? <Check size={18} /> : i + 1}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        {[3, 6, 11].map((n) => (
          <span
            key={n}
            className={
              "flex flex-1 items-center justify-center gap-1 rounded-xl py-2 text-sm font-bold " +
              (progress.ids.length >= n
                ? "bg-amber-100 text-amber-950"
                : "bg-secondary text-muted-foreground")
            }
          >
            <Award size={19} />
            {n}
            <span className="sr-only">
              {progress.ids.length >= n ? " conseguida" : " pendiente"}
            </span>
          </span>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Un sello por parada. Tus medallas se guardan en este navegador.
      </p>
    </div>
  );
  const stopList = (
    <ol
      className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Paradas de la ruta"
    >
      {list.map((s) => (
        <li key={s.id} className="paper flex items-center">
          <button
            className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-3 text-left"
            onClick={() => choose(s)}
          >
            <Thumbnail
              stop={s}
              visited={progress.ids.includes(s.id)}
              number={(q.trim() ? monigotesStops : stops).indexOf(s) + 1}
            />
            <span>
              <strong className="block leading-tight">{s.name}</strong>
              <span className="text-sm text-muted-foreground">
                {s.address}
                {origin && " · " + formatKm(distance(origin, s.point))}
              </span>
            </span>
          </button>
          <Link
            href={stopPath(s)}
            prefetch={false}
            className="sea grid size-11 shrink-0 place-items-center"
            aria-label={"Ver ficha de " + s.name}
          >
            <ChevronRight />
          </Link>
        </li>
      ))}
    </ol>
  );
  const tabs = [
    ["mapa", "Mapa", Map],
    ["paradas", "Paradas", List],
    ["fotos", "Fotos", Camera],
    ["mas", "Más", Ellipsis],
  ] as const;
  const navigation = (mobile: boolean) => (
    <nav
      className={
        mobile
          ? "lg:hidden sticky bottom-0 z-20 mx-auto mt-auto grid w-full max-w-xl grid-cols-4 rounded-t-2xl border bg-card p-1 pb-[max(4px,env(safe-area-inset-bottom))] shadow-lg"
          : "hidden lg:flex items-center gap-1 text-sm"
      }
      aria-label="Navegación del recorrido"
    >
      {tabs.map(([key, label, Icon]) => (
        <button
          key={key}
          className="flex min-h-12 flex-col lg:flex-row lg:px-2 lg:min-h-11 items-center justify-center gap-1 rounded-xl text-xs font-bold aria-pressed:bg-accent aria-pressed:text-[var(--sea)]"
          aria-pressed={view === key}
          onClick={() => open(key, key === "mapa" ? undefined : current.id)}
        >
          <Icon size={20} />
          {label}
        </button>
      ))}
    </nav>
  );
  return (
    <section
      ref={panel}
      aria-label="Explora la ruta"
      className="google-auto-adsense-exclude scroll-mt-1 flex min-h-[calc(100svh-0.5rem)] flex-col"
    >
      {view !== "mapa" && (
        <div className="hidden lg:block lg:mb-4">{navigation(false)}</div>
      )}
      {view === "mapa" && (
        <div className="mb-2 space-y-2 lg:mb-4">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-4">
            <label className="relative block">
              <Search className="sea absolute left-3 top-3.5" size={19} />
              <input
                type="search"
                className="field-input !pl-11"
                placeholder="Busca un monigote o calle…"
                aria-label="Buscar monigote o calle"
                value={q}
                onChange={(e) => search(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") search("");
                  if (e.key === "Enter" && q.trim() && list.length) {
                    e.currentTarget.blur();
                    choose(list[0]);
                  }
                }}
              />
            </label>

            <div className="flex items-center justify-between gap-2">
              {options}
              <button
                className="sea flex min-h-11 items-center justify-center gap-1 rounded-full bg-accent px-2 text-xs font-bold aria-pressed:bg-teal-800 aria-pressed:text-white"
                aria-pressed={tracking}
                onClick={gps}
              >
                <LocateFixed size={17} />
                {tracking
                  ? origin
                    ? "Apagar GPS"
                    : "Cancelar"
                  : "Cerca de mí"}
              </button>
            </div>
            {navigation(false)}
          </div>
          {q.trim() && (
            <div className="max-h-52 overflow-y-auto rounded-xl bg-card p-1">
              <div className="flex items-center justify-between text-sm">
                <strong role="status">
                  {list.length
                    ? list.length +
                      (list.length === 1 ? " coincidencia" : " coincidencias")
                    : "Sin coincidencias en la ruta"}
                </strong>
                <button
                  className="link-more min-h-10"
                  onClick={() => search("")}
                >
                  Limpiar
                </button>
              </div>
              {results.extra && (
                <a className="link-more" href="#futurama">
                  Futurama · Ver ubicación →
                </a>
              )}
              {stopList}
            </div>
          )}
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
      {view === "mapa" && (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_clamp(360px,32vw,420px)] lg:gap-x-5">
          <div className="relative lg:contents">
            <RouteMap
              expanded={collapsed}
              stops={stops}
              ordered={stops}
              path={route.path}
              selected={selected ? current : undefined}
              origin={origin}
              choose={choose}
              visited={progress.ids}
            />
            <p className="text-center text-xs text-muted-foreground lg:my-1 lg:col-start-1 lg:row-start-2">
              Toca un número para ver la parada · {formatKm(route.km)} ·{" "}
              {route.minutes} min a pie
            </p>
          </div>
          <article
            className="paper relative flex touch-pan-y flex-col gap-2 p-3 pt-0 shadow-sm lg:gap-3 lg:p-4"
            onTouchStart={(e) => {
              touch.current =
                e.touches.length === 1
                  ? [e.touches[0].clientX, e.touches[0].clientY]
                  : [];
            }}
            onTouchEnd={(e) => {
              const [x, y] = touch.current,
                t = e.changedTouches[0];
              const dx = t.clientX - x,
                dy = t.clientY - y;
              const dest = stops[index + (dx < 0 ? 1 : -1)];
              if (
                dest &&
                Math.abs(dx) > 60 &&
                Math.abs(dx) > Math.abs(dy) * 1.5
              )
                choose(dest);
            }}
          >
            <button
              className="flex -mb-2 min-h-7 touch-none items-center justify-center lg:hidden"
              aria-expanded={!collapsed}
              aria-label={collapsed ? "Mostrar parada" : "Ampliar mapa"}
              onClick={() => collapse(!collapsed)}
              onTouchEnd={(e) => {
                const dy = e.changedTouches[0].clientY - touch.current[1];
                if (Math.abs(dy) > 24) {
                  e.stopPropagation();
                  collapse(dy > 0);
                }
              }}
            >
              <span className="h-1 w-12 rounded-full bg-muted-foreground/40" />
              <ChevronDown
                size={18}
                className={
                  collapsed ? "absolute right-4 rotate-180" : "absolute right-4"
                }
              />
            </button>
            <div className="flex items-center justify-between gap-2 text-sm font-bold">
              <button
                aria-label="Anterior"
                title="Anterior"
                disabled={!index}
                onClick={() => choose(stops[index - 1])}
                className="grid size-10 place-items-center rounded-full border hover:bg-accent disabled:opacity-35"
              >
                <ArrowLeft size={18} />
              </button>
              <span className="sea mr-auto">
                Parada {index + 1} de {stops.length}
              </span>
              <button
                className="min-h-10 text-xs text-muted-foreground hover:underline"
                onClick={showPassport}
              >
                {visited} {visited === 1 ? "visitada" : "visitadas"} · Pasaporte
                →
              </button>
            </div>
            <div className={collapsed ? "hidden lg:contents" : "contents"}>
              <div
                className="flex flex-1 items-center gap-3 lg:flex-col lg:items-stretch"
                aria-live="polite"
              >
                {current.photos ? (
                  <StopImage photo={current.photos[0]} />
                ) : (
                  <div className="flex shrink-0 items-center justify-center lg:h-[clamp(180px,23svh,265px)] lg:rounded-xl lg:bg-accent">
                    <span
                      className="relative block size-24 overflow-hidden rounded-xl lg:size-40"
                      role="img"
                      aria-label={"Ilustración de referencia · " + current.name}
                      style={{
                        backgroundImage: "url(/monigotes-ilustraciones.webp)",
                        backgroundSize: "300% 200%",
                        backgroundPosition: artwork[current.id] ?? "100% 100%",
                      }}
                    >
                      <span className="absolute inset-x-0 bottom-0 bg-black/75 py-1 text-center text-xs text-white">
                        Ilustración
                      </span>
                    </span>
                  </div>
                )}
                <div className="my-auto">
                  <h2 className="text-lg font-extrabold leading-tight lg:text-2xl">
                    {current.name}
                  </h2>
                  <p className="mt-1 text-base text-muted-foreground">
                    {current.address}
                  </p>
                  {origin && (
                    <p className="sea text-sm">
                      {formatKm(distance(origin, current.point))} en línea recta
                    </p>
                  )}
                  {current.photos && <PhotoCredit photo={current.photos[0]} />}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Directions stop={current} />
                <button
                  className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#006d66] text-sm font-bold text-white hover:bg-[#00544f] sm:text-base"
                  onClick={() =>
                    index + 1 < stops.length
                      ? choose(stops[index + 1])
                      : showPassport()
                  }
                >
                  {index + 1 < stops.length ? "Siguiente" : "Pasaporte"}{" "}
                  <ArrowRight size={18} aria-hidden />
                </button>
              </div>
              <Visit
                trip={route}
                stop={current}
                progress={{ ...progress, toggle: mark }}
              >
                <Share stop={current} />
              </Visit>
              {reward && (
                <p
                  key={reward + visited}
                  role="status"
                  className="flex items-center gap-2 rounded-xl bg-amber-100 p-2 text-sm font-bold text-amber-950"
                >
                  <Award
                    className="motion-safe:animate-bounce [animation-iteration-count:2]"
                    size={20}
                  />
                  {reward}
                </p>
              )}
              {complete && <TripTools trip={route} ids={progress.ids} finish />}
            </div>
          </article>
          <div className="col-span-full w-full min-w-0 empty:hidden lg:order-last">
            <Slot />
          </div>
        </div>
      )}
      {view === "mapa" && !q.trim() && (
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold">Todas las paradas</h2>
            <button
              className="link-more min-h-11"
              onClick={() => open("fotos", current.id)}
            >
              <Camera size={17} /> Ver fotos
            </button>
          </div>
          {stopList}
          <TripTools trip={route} ids={progress.ids} toolsOnly />
        </div>
      )}
      {(view === "paradas" || view === "fotos") && (
        <div className="space-y-4">
          <label className="relative block">
            <Search className="sea absolute left-3 top-3.5" size={19} />
            <input
              type="search"
              className="field-input !pl-11"
              placeholder="Busca un personaje o calle…"
              aria-label="Buscar monigote o calle"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {results.extra && (
            <a className="link-more" href="#futurama">
              Futurama · Ver ubicación →
            </a>
          )}
          {!list.length ? (
            <p>
              No encontramos esa parada.{" "}
              <button className="underline" onClick={() => search("")}>
                Quitar búsqueda
              </button>
            </p>
          ) : view === "fotos" ? (
            <Gallery stops={list} choose={choose} />
          ) : (
            stopList
          )}
          {view === "paradas" && passport}
        </div>
      )}
      {view === "mas" && (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h2 className="mb-3 text-xl font-bold">Tu recorrido</h2>
            <TripTools trip={route} ids={progress.ids} />
            {passport}
          </div>
          <div className="paper space-y-4 p-4">
            <h2 className="text-xl font-bold">{current.name}</h2>
            <Actions stop={current} />
            <Community key={current.id} stop={current} />
            <Report stop={current} />
            <Link className="link-more block" href={stopPath(current)}>
              Ver ubicación y paradas cercanas →
            </Link>
          </div>
        </div>
      )}
      <p className="my-3 text-xs text-muted-foreground">
        Ubicaciones aproximadas. Las fotos de taller muestran figuras en
        construcción.
      </p>
      {navigation(true)}
    </section>
  );
}
