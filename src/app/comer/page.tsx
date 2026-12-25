import Image from "next/image";
import { PhotoCredits } from "../sobre-guayaquil/PhotoCredits";
import Link from "next/link";
import { Explorer } from "../descubrir/Explorer";
import { CityNav } from "../descubrir/CityNav";
import { cityData, approvedDining } from "@/lib/city/data";
import { directory } from "@/lib/city/catalog";
import { localNow } from "../events/calendar";
export const metadata = {
  title: "Restaurantes, cafés, bares y huecas en Guayaquil",
  alternates: { canonical: "/comer" },
};
export const revalidate = 300;
export default async function Dining() {
  const { businesses, pins, ads, top, links } = await cityData();
  const ideas = [
    ...directory().filter((i) => i.kind),
    ...approvedDining({ businesses, pins, links }),
  ].map((i) => ({
    ...i,
    highlight: ads.find(
      (a) => a.target === i.id && ["premium", "promo"].includes(a.product),
    )?.title,
  }));
  return (
    <div className="wrap pt-6">
      <CityNav current="comer" />
      <div className="relative mb-6 hidden h-44 overflow-hidden rounded-3xl md:block">
        <Image
          fill
          sizes="90vw"
          className="object-cover"
          src="/guia/ceviche.jpg"
          alt="Ceviche de camarón ecuatoriano"
        />
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        <Link className="chip" href="/huecas">
          Mapa de huecas →
        </Link>
        <Link className="chip" href="/hoy?ver=promos">
          Promociones de hoy →
        </Link>
        <Link className="chip" href="/hoy?ver=cerca&tipo=comer">
          Abierto cerca de mí →
        </Link>
      </div>
      <Explorer
        ideas={ideas}
        top={top}
        ads={ads}
        initial=""
        query=""
        dining
        now={localNow()}
      />
      <div className="mt-8 flex flex-wrap gap-6">
        <Link className="link-more" href="/negocios">
          Gestionar mi establecimiento →
        </Link>
        <Link className="link-more" href="/sobre-guayaquil/gastronomia">
          Guía de platos típicos →
        </Link>
      </div>
      <PhotoCredits image="/guia/ceviche.jpg" />
    </div>
  );
}
