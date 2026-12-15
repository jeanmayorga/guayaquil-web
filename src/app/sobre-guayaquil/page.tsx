import { LocalNav } from "@/components/Local";
import { Metadata } from "next";
import Link from "next/link";

import { ArrowRight, Bus, Sun, CalendarDays } from "lucide-react";
import { places } from "./places";
import { GuideHero } from "./GuideHero";
import { PlaceExplorer } from "./PlaceExplorer";
import { placeCard } from "./explore";
import { PhotoCredits } from "./PhotoCredits";

export const metadata: Metadata = {
  title: {
    absolute: "Conoce Guayaquil: guía turística de la Perla del Pacífico",
  },
  description:
    "Qué ver y hacer en Guayaquil, Ecuador: Malecón 2000, Las Peñas, el Cerro Santa Ana, el Parque de las Iguanas, gastronomía, clima y cómo moverte por la ciudad.",
  keywords: [
    "turismo Guayaquil",
    "qué hacer en Guayaquil",
    "qué visitar en Guayaquil",
    "lugares turísticos Guayaquil",
    "Guayaquil Ecuador",
    "Malecón 2000",
    "Las Peñas Guayaquil",
    "Perla del Pacífico",
  ],
  alternates: { canonical: "/sobre-guayaquil" },
  openGraph: {
    siteName: "Guayaquil App",
    title: "Conoce Guayaquil: qué ver y hacer en la Perla del Pacífico",
    description:
      "Guía turística de Guayaquil: atractivos, gastronomía, clima y cómo moverte por la ciudad.",
    url: "https://www.guayaquil.app/sobre-guayaquil",
    type: "article",
    images: [
      {
        url: "https://www.guayaquil.app/block1.webp",
        width: 1120,
        height: 732,
      },
    ],
  },
};

export default function SobreGuayaquilPage() {
  return (
    <div className="wrap">
      <GuideHero />
      <LocalNav />
      <PlaceExplorer cards={places.map(placeCard)} />
      <section className="mt-14 border-t pt-9">
        <h2 className="section-title">Antes de salir</h2>
        <div className="mt-6 grid gap-7 md:grid-cols-3">
          <div>
            <h3 className="flex items-center gap-2 text-xl">
              <Sun className="sea" size={21} aria-hidden /> Clima
            </h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              Reserva las primeras horas de la mañana o el final de la tarde
              para caminar. De enero a mayo suele llover más. Lleva agua y un
              paraguas ligero.
            </p>
          </div>
          <div>
            <h3 className="flex items-center gap-2 text-xl">
              <Bus className="sea" size={21} aria-hidden /> Cómo moverte
            </h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              Puedes ir a pie del Parque de las Iguanas al Malecón 2000. Para
              otras zonas, consulta las{" "}
              <a
                href="https://turismo.guayaquil.gob.ec/es/descubre-gye/movilidad"
                className="sea font-semibold underline underline-offset-4"
              >
                rutas de la Metrovía y la Aerovía
              </a>
              .
            </p>
          </div>
          <div>
            <h3 className="flex items-center gap-2 text-xl">
              <CalendarDays className="sea" size={21} aria-hidden /> Agenda de
              la ciudad
            </h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              Combina tu paseo con un concierto, una obra de teatro o un
              partido.
            </p>
            <Link href="/eventos" className="link-more mt-3">
              Ver eventos <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </section>
      <PhotoCredits />
    </div>
  );
}
