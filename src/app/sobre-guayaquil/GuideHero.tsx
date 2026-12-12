"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Route,
  Utensils,
} from "lucide-react";
import { IntentLink as Link } from "@/components/IntentLink";
import styles from "./guide.module.css";

const views = [
  {
    name: "Cerro Santa Ana",
    slug: "las-penas-cerro-santa-ana",
    image: "/block1.webp",
    position: "50% 41%",
  },
  {
    name: "Puerto Santa Ana",
    slug: "puerto-santa-ana",
    image: "/block3.webp",
    position: "50% 52%",
  },
  {
    name: "Malecón 2000",
    slug: "malecon-2000",
    image: "/guia/malecon.jpg",
    position: "70% 36%",
  },
];

export function GuideHero() {
  const [index, setIndex] = useState(0);
  const view = views[index];

  return (
    <section aria-label="Postales de Guayaquil" className={styles.hero}>
      <div className={styles.photo}>
        <Image
          src={view.image}
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          sizes="(max-width: 760px) 91vw, (max-width: 1340px) 66vw, 880px"
          className="object-cover"
          style={{ objectPosition: view.position }}
        />
      </div>
      <div className={styles.intro}>
        <p className="eyebrow text-[#ffdfa2]">
          <MapPin size={16} aria-hidden /> Guayas, Ecuador
        </p>
        <h1 className="mt-4">
          Guía de
          <br />
          <span className="relative">
            Guayaquil
            <svg
              aria-hidden
              viewBox="0 0 300 14"
              className="absolute -bottom-[0.12em] left-[4%] w-[86%]"
            >
              <path
                fill="#ff713d"
                d="M1 11Q113 -6 288 5Q304 9 292 10Q147 5 4 14Z"
              />
            </svg>
          </span>
        </h1>
        <div className="mt-9 flex flex-wrap gap-2.5">
          <Link
            href="/sobre-guayaquil/guayaquil-en-un-dia"
            className="pill bg-white text-[#0b303c]"
          >
            <Route size={18} aria-hidden /> Ruta de un día
          </Link>
          <Link
            href="/sobre-guayaquil/gastronomia"
            className="pill border border-white/60 bg-[#072631]/40 text-white"
          >
            <Utensils size={17} aria-hidden /> Qué comer
          </Link>
        </div>
      </div>
      <div className={styles.controls}>
        <span aria-live="polite" aria-atomic="true">
          <Link
            href={"/sobre-guayaquil/" + view.slug}
            className="mr-1 flex items-center gap-1.5 py-3 text-sm font-bold underline-offset-4 hover:underline"
          >
            <MapPin size={16} aria-hidden /> {view.name}
          </Link>
        </span>
        <button
          aria-label="Foto anterior"
          onClick={() => setIndex((index + views.length - 1) % views.length)}
        >
          <ChevronLeft size={19} aria-hidden />
        </button>
        <button
          aria-label="Foto siguiente"
          onClick={() => setIndex((index + 1) % views.length)}
        >
          <ChevronRight size={19} aria-hidden />
        </button>
      </div>
    </section>
  );
}
