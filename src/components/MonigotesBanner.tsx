import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import {
  coverPhoto,
  monigotesPath,
  monigotesStops,
} from "@/lib/city/monigotes";
import { PressPhoto } from "./PressPhoto";

export function MonigotesBanner({
  result,
}: {
  result?: { id: string; name: string; address: string; href: string };
}) {
  const photo = result?.id
    ? monigotesStops.find((s) => s.id === result.id)?.photos?.[0]
    : coverPhoto;
  return (
    <Link
      href={result?.href ?? monigotesPath}
      className="group my-4 flex items-center overflow-hidden rounded-2xl bg-[#0b3441] text-white"
    >
      <div className="relative w-[26%] max-w-56 shrink-0 self-stretch">
        {photo ? (
          <PressPhoto photo={photo} small />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-[#075851]">
            <MapPin size={32} aria-hidden />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 px-3 py-3 sm:px-5">
        <p className="text-xs font-bold text-[#ffdb96]">
          {result?.id
            ? "Ruta de los Monigotes"
            : "Suroeste de Guayaquil · 2026"}
        </p>
        <h2 className="my-1 text-lg font-extrabold leading-tight group-hover:underline sm:text-2xl">
          {result?.name ?? "Ruta de los Monigotes Gigantes"}
        </h2>
        <p className="text-sm">
          {result?.address ?? "Ver mapa y fotos · 11 paradas"}
        </p>
      </div>
      <ArrowRight
        size={21}
        className="mr-3 shrink-0 text-[#ffdb96] sm:mr-6"
        aria-hidden
      />
    </Link>
  );
}
