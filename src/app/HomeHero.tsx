"use client";

import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  Map,
  MapPin,
  Search,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  coverPhoto,
  monigotesPath,
  monigotesStops,
  showMonigotes,
} from "@/lib/city/monigotes";
import { eventDate } from "./events/calendar";
import { useAgendaClock } from "./events/components/useAgendaClock";

function HomeSearch({ className }: { className: string }) {
  return (
    <form
      className={"hero-search " + className}
      action="/descubrir"
      role="search"
    >
      <Search size={21} aria-hidden />
      <input
        aria-label="Buscar eventos o lugares"
        name="q"
        maxLength={120}
        type="search"
        placeholder="Evento, película o lugar"
      />
      <button aria-label="Buscar">
        <ArrowRight size={23} />
      </button>
    </form>
  );
}

function Underline() {
  return (
    <svg
      viewBox="0 0 300 14"
      className="absolute -bottom-2 left-[3%] w-4/5"
      aria-hidden="true"
    >
      <path fill="#f75f30" d="M1 11Q113 -6 288 5Q304 9 292 10Q147 5 4 14Z" />
    </svg>
  );
}

function RiverImage() {
  return (
    <Image
      src="/guayaquil-rio.png"
      preload
      fill
      alt="Ilustración del cerro Santa Ana a orillas del río Guayas"
      sizes="(max-width:640px) 91vw, (max-width:1340px) 67vw, 891px"
    />
  );
}

function MonigotesHero() {
  const [photoFailed, setPhotoFailed] = useState(false);
  return (
    <section className="monigotes-hero google-auto-adsense-exclude">
      <div className="monigotes-photo">
        {photoFailed ? (
          <RiverImage />
        ) : (
          <Image
            src={coverPhoto.src}
            alt={
              "Monigote gigante de " +
              coverPhoto.label +
              " en el suroeste de Guayaquil"
            }
            fill
            unoptimized
            preload
            onError={() => setPhotoFailed(true)}
          />
        )}
      </div>
      <div className="monigotes-copy">
        <p className="eyebrow text-[#91ead7] max-sm:text-[10px]">
          <MapPin size={16} aria-hidden />
          Suroeste de Guayaquil · {monigotesStops.length} paradas
        </p>
        <h1 className="mt-3 font-extrabold">
          Ruta de los <br />
          Monigotes <br />
          <span className="text-[#ffdb96]">
            <span className="relative">
              Gigantes
              <Underline />
            </span>{" "}
            2026
          </span>
        </h1>
        <div className="mt-7 flex gap-2 sm:mt-9 sm:gap-3">
          <Link
            href={monigotesPath}
            className="pill min-h-12 bg-[#ffdb96] text-[#0b303c] hover:bg-[#ffe8b7] max-sm:flex-1 max-sm:px-2 sm:px-6 sm:text-base"
          >
            <Map size={20} aria-hidden /> Ver mapa
          </Link>
          <Link
            href={monigotesPath + "?vista=fotos"}
            className="pill min-h-12 border border-white/65 bg-transparent text-white hover:bg-white/10 max-sm:flex-1 max-sm:px-2 sm:px-6 sm:text-base"
          >
            <Camera size={20} aria-hidden /> Ver fotos
          </Link>
        </div>
      </div>
      {!photoFailed && (
        <a
          href={coverPhoto.source}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute right-2 top-2 rounded-lg bg-black/65 px-2 py-1 text-[11px] font-medium hover:underline md:bottom-4 md:right-4 md:top-auto md:py-1.5 md:text-xs"
        >
          <span className="max-sm:sr-only">Foto de </span>
          {coverPhoto.credit}
        </a>
      )}
    </section>
  );
}

export function HomeHero({ now: initialNow }: { now: string }) {
  // El reloj local también actualiza las pestañas abiertas al terminar la temporada.
  const now = useAgendaClock(initialNow);
  const date = format(eventDate(now), "EEEE d 'de' MMMM", { locale: es });
  if (showMonigotes(now)) {
    return (
      <>
        <MonigotesHero />
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="eyebrow mb-1 max-md:hidden">
              <CalendarDays size={16} aria-hidden /> {date}
            </p>
            <h2 className="text-2xl font-extrabold lg:text-3xl">
              ¿Qué hacer en Guayaquil?
            </h2>
          </div>
          <HomeSearch className="w-full max-w-none border-border text-[#0b303c] md:w-1/2" />
        </div>
      </>
    );
  }
  return (
    <section className="river google-auto-adsense-exclude">
      <div className="river-art">
        <RiverImage />
      </div>
      <div className="hero-copy">
        <p className="eyebrow mb-5 !text-[#075851]">
          <CalendarDays size={17} />
          {date}
        </p>
        <h1>
          ¿Qué hacer en
          <br />
          <span className="relative">
            Guayaquil?
            <Underline />
          </span>
        </h1>
        <HomeSearch className="mt-9" />
      </div>
    </section>
  );
}
