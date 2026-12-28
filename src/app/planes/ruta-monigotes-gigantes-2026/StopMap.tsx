"use client";

import { TripTools, Visit, Report, useVisits } from "./Trip";
import { Community } from "./Community";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  ChevronRight,
  Footprints,
  LocateFixed,
  Map,
  MapPin,
  MessageCircle,
  Navigation,
  Search,
  X,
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
  stopUrl,
  stopPath,
  type Stop,
  type Photo,
} from "@/lib/city/monigotes";

const RouteMap = dynamic(() => import("./RouteMap"), {
  ssr: false,
  loading: () => (
    <div
      className="grid h-[clamp(245px,32svh,365px)] place-items-center rounded-2xl bg-accent lg:h-[410px]"
      role="status"
    >
      Cargando mapa…
    </div>
  ),
});

function Actions({ stop }: { stop: Stop }) {
  const message =
    stop.name +
    " · " +
    stop.address +
    ", Guayaquil\nhttps://www.guayaquil.app" +
    stopPath(stop);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        className="pill min-h-11 flex-1 !px-3 whitespace-nowrap"
        href={directions(stop)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={"Cómo llegar a " + stop.name + " en Google Maps"}
        onClick={() => track("monigote_maps", { parada: stop.id })}
      >
        <Navigation size={16} aria-hidden /> Cómo llegar
      </a>
      <a
        className="chip min-h-11 justify-center max-[360px]:!px-2"
        href={"https://wa.me/?text=" + encodeURIComponent(message)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={"Compartir " + stop.name + " por WhatsApp"}
        onClick={() => track("monigote_share", { parada: stop.id })}
      >
        <MessageCircle size={17} aria-hidden /> WhatsApp
      </a>
    </div>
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

function StopImage({ photo }: { photo: Photo }) {
  return (
    <a
      className="relative block h-[86px] w-[96px] shrink-0 overflow-hidden rounded-xl sm:h-28 sm:w-40"
      href={photo.src}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={"Ampliar foto de " + photo.label}
    >
      <PressPhoto photo={photo} small />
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
  const [selected, select] = useState(initial);
  const [q, setQuery] = useState(query);
  const [gallery, showGallery] = useState(photos);
  const [short, setShort] = useState(compact);
  const [origin, locate] = useState<Point>();
  const [nearby, setNearby] = useState(false);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const request = useRef(0);
  const start =
    nearby && origin
      ? closest(short ? walk(true).stops : monigotesStops, origin).id
      : undefined;
  const route = useMemo(() => walk(short, start), [short, start]);
  const searching = q.trim().length > 0;
  const results = useMemo(() => findStops(q), [q]);
  const stops = searching ? results.stops : route.stops;
  const ordered = searching ? monigotesStops : route.stops;
  const current = stops.find((s) => s.id === selected) ?? stops[0];
  const index = stops.indexOf(current);
  const position = current && ordered.indexOf(current) + 1;
  function setView(photos: boolean) {
    showGallery(photos);
    const params = new URLSearchParams();
    if (photos) params.set("vista", "fotos");
    if (short) params.set("ruta", "corta");
    if (selected) params.set("parada", selected);
    history.replaceState(
      history.state,
      "",
      monigotesPath + (params.size ? "?" + params : ""),
    );
  }
  const choose = useCallback(
    (stop: Stop) => {
      select(stop.id);
      showGallery(false);
      history.replaceState(
        history.state,
        "",
        stopUrl(stop.id) + (short && !searching ? "&ruta=corta" : ""),
      );
      track("monigote_stop", { parada: stop.id });
      requestAnimationFrame(() =>
        panel.current?.scrollIntoView({ block: "start" }),
      );
    },
    [short, searching],
  );
  function clearSelection() {
    request.current++;
    setLocating(false);
    setNotice("");
    select(undefined);
    history.replaceState(history.state, "", monigotesPath);
  }
  function changeRoute(isShort: boolean) {
    clearSelection();
    setNearby(false);
    showGallery(false);
    setQuery("");
    setShort(isShort);
    if (isShort)
      history.replaceState(history.state, "", monigotesPath + "?ruta=corta");
    track("monigote_route", { tipo: isShort ? "corta" : "completa" });
  }
  function near() {
    const id = ++request.current;
    function error() {
      if (id !== request.current) return;
      setLocating(false);
      setNotice(
        "No pudimos obtener tu ubicación. Puedes activar el permiso del navegador o elegir una parada en el mapa.",
      );
    }
    if (!navigator.geolocation) {
      error();
      return;
    }
    setLocating(true);
    setNotice("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id !== request.current) return;
        const point: Point = [coords.latitude, coords.longitude];
        locate(point);
        setNearby(true);
        setLocating(false);
        setQuery("");
        choose(closest(route.stops, point));
        track("monigote_nearby");
      },
      error,
      { timeout: 10000, maximumAge: 60000, enableHighAccuracy: true },
    );
  }
  function search(value: string) {
    clearSelection();
    setQuery(value);
    setNearby(false);
  }
  const linkClass =
    "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-bold hover:underline aria-pressed:bg-primary aria-pressed:text-primary-foreground";
  return (
    <section
      aria-label="Explora la ruta"
      className="google-auto-adsense-exclude"
    >
      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="relative block flex-1 md:max-w-xl">
          <Search
            size={19}
            className="sea absolute left-3.5 top-3.5"
            aria-hidden
          />
          <input
            type="search"
            aria-label="Buscar monigote o calle"
            className="field-input !pl-11 !text-base"
            placeholder="Busca un personaje o calle…"
            value={q}
            onChange={(e) => search(e.target.value)}
            maxLength={100}
          />
        </label>
        <div className="flex items-center gap-1 rounded-full bg-secondary p-1 md:min-w-[380px]">
          <button
            type="button"
            className={linkClass}
            aria-pressed={!gallery}
            onClick={() => setView(false)}
          >
            <Map size={17} aria-hidden />
            Mapa
          </button>
          <button
            type="button"
            className={linkClass}
            aria-pressed={gallery}
            onClick={() => {
              setView(true);
              track("monigote_photos");
            }}
          >
            <Camera size={17} aria-hidden />
            Fotos
          </button>
          <button
            type="button"
            className={linkClass + " !flex-auto whitespace-nowrap"}
            aria-pressed={nearby && !gallery}
            onClick={near}
            disabled={locating}
          >
            <LocateFixed size={17} aria-hidden />
            {locating ? "Buscando…" : "Cerca de mí"}
          </button>
        </div>
      </div>
      {notice && (
        <p role="status" className="mb-3 rounded-xl bg-muted p-3 text-sm">
          {notice}
        </p>
      )}
      {searching ? (
        <div className="mb-3 flex items-center justify-between gap-2">
          <b role="status">
            {stops.length === 1 ? "1 parada" : stops.length + " paradas"}{" "}
            {results.extra ? "en la ruta" : ""}
          </b>
          <button className="link-more min-h-11" onClick={() => search("")}>
            <X size={16} aria-hidden />
            Quitar búsqueda
          </button>
        </div>
      ) : (
        !gallery && (
          <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="flex gap-2">
              <button
                className="chip min-h-11"
                aria-pressed={!short && !nearby}
                onClick={() => changeRoute(false)}
              >
                Completa · 11
              </button>
              <button
                className="chip min-h-11"
                aria-pressed={short && !nearby}
                onClick={() => changeRoute(true)}
              >
                Corta · 6
              </button>
            </div>
            <p
              className="flex items-center gap-1.5 text-sm text-muted-foreground"
              role="status"
            >
              <Footprints size={17} aria-hidden />
              {nearby ? stops.length + " paradas · " : ""}
              {formatKm(route.km)} · unos {route.minutes} min a pie sin pausas
            </p>
          </div>
        )
      )}
      {!searching && <TripTools trip={route} ids={progress.ids} />}
      {results.extra && (
        <a className="paper mb-3 block p-4 hover:underline" href="#futurama">
          Futurama · Exhibición independiente en la 18 y Francisco Segura →
        </a>
      )}
      {!stops.length ? (
        !results.extra && (
          <div className="paper p-5">
            <h2 className="text-xl">No encontramos ese monigote</h2>
            <p className="mt-1">Prueba con «Doom», «Roblox» o «calle 16».</p>
            <button
              className="link-more mt-2 min-h-11"
              onClick={() => changeRoute(false)}
            >
              Ver las 11 paradas
            </button>
          </div>
        )
      ) : gallery ? (
        <Gallery stops={stops} choose={choose} />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(345px,1fr)]">
          <div className="min-w-0 scroll-mt-3" ref={panel}>
            <RouteMap
              key={short ? "short" : "all"}
              stops={stops}
              ordered={ordered}
              path={searching ? [] : route.path}
              selected={selected ? current : undefined}
              choose={choose}
              origin={origin}
            />
            <article className="paper mt-3 p-3 sm:p-4" aria-live="polite">
              <div className="mb-3 flex items-center gap-3">
                {current.photos && <StopImage photo={current.photos[0]} />}
                <div className="min-w-0">
                  <p className="sea mb-1 text-xs font-extrabold uppercase tracking-wider">
                    {nearby && !index
                      ? "Más cercana · "
                      : !searching && !index
                        ? "Empieza aquí · "
                        : ""}
                    Parada {position} de {ordered.length}
                  </p>
                  <h2 className="text-lg font-extrabold leading-tight sm:text-2xl">
                    {current.name}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {current.address}
                  </p>
                  {current.photos?.[0] && (
                    <p className="text-sm text-muted-foreground">
                      Foto de <PhotoCredit photo={current.photos[0]} />
                    </p>
                  )}
                  {origin && (
                    <p className="sea text-sm font-bold">
                      {formatKm(distance(origin, current.point))} en línea recta
                    </p>
                  )}
                </div>
              </div>
              {!searching && (
                <Visit trip={route} stop={current} progress={progress} />
              )}
              <div className="flex flex-wrap items-center justify-between gap-x-2">
                <div className="grow">
                  <Actions stop={current} />
                </div>
                {stops.length > 1 && (
                  <div className="flex w-full items-center justify-between gap-2 pt-2 sm:w-auto sm:pt-0">
                    <button
                      className="link-more min-h-11 text-sm disabled:opacity-40"
                      disabled={index === 0}
                      onClick={() => choose(stops[index - 1])}
                    >
                      <ArrowLeft size={16} aria-hidden />
                      Anterior
                    </button>
                    {index === stops.length - 1 ? (
                      <button
                        className="link-more min-h-11 text-sm"
                        onClick={() => choose(stops[0])}
                      >
                        Volver al inicio
                      </button>
                    ) : (
                      <button
                        className="link-more min-h-11 text-sm"
                        onClick={() => choose(stops[index + 1])}
                      >
                        Siguiente
                        <ArrowRight size={16} aria-hidden />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <Link
                href={stopPath(current)}
                prefetch={false}
                className="link-more min-h-11 text-sm"
              >
                Ver ubicación y paradas cercanas{" "}
                <ChevronRight size={16} aria-hidden />
              </Link>
              <Community key={current.id} stop={current} />
              <Report stop={current} />
            </article>
          </div>
          <div>
            <h2 className="mb-2 text-xl font-extrabold">
              {searching ? "Resultados" : "Paradas del recorrido"}
            </h2>
            <ol
              className="grid gap-2 lg:max-h-[615px] lg:overflow-y-auto lg:pr-2"
              aria-label="Paradas de la ruta"
            >
              {stops.map((s) => (
                <li key={s.id} className="relative">
                  <button
                    className="paper flex w-full items-center gap-3 p-3 pr-14 text-left hover:border-[var(--sea)] aria-[current=step]:border-[var(--sea)] aria-[current=step]:bg-accent"
                    aria-current={s === current ? "step" : undefined}
                    onClick={() => choose(s)}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#005d57] text-sm font-bold text-white">
                      {progress.ids.includes(s.id)
                        ? "✓"
                        : ordered.indexOf(s) + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block leading-tight">{s.name}</strong>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {s.address}
                        {origin && " · " + formatKm(distance(origin, s.point))}
                      </span>
                    </span>
                    {s.photos && (
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-xl">
                        <PressPhoto photo={s.photos[0]} small />
                      </span>
                    )}
                  </button>
                  <Link
                    aria-label={"Ver ficha de " + s.name}
                    title="Ver ficha"
                    prefetch={false}
                    href={stopPath(s)}
                    className="sea absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full hover:bg-secondary"
                  >
                    <ChevronRight size={21} aria-hidden />
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
      <p className="mt-4 text-sm text-muted-foreground">
        Los puntos indican cruces o tramos aproximados. Las fotos de taller
        muestran las figuras en construcción.
      </p>
    </section>
  );
}
