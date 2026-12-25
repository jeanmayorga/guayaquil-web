import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { coverPhoto, monigotesPath, stopUrl } from "@/lib/city/monigotes";
import { PressPhoto } from "./PressPhoto";

export function MonigotesBanner({
  result,
  query,
}: {
  result?: { id: string; name: string; address: string };
  query?: string;
}) {
  return (
    <Link
      href={
        result?.id
          ? stopUrl(result.id)
          : monigotesPath + (query ? "?q=" + encodeURIComponent(query) : "")
      }
      className="group my-4 flex items-center overflow-hidden rounded-2xl bg-[#0b3441] text-white"
    >
      <div className="relative w-[26%] max-w-56 shrink-0 self-stretch">
        <PressPhoto photo={coverPhoto} small />
      </div>
      <div className="min-w-0 flex-1 px-3 py-3 sm:px-5">
        <p className="text-xs font-bold text-[#ffdb96]">
          {result?.id
            ? "Ruta de los Monigotes"
            : "Suroeste de Guayaquil · 2026"}
        </p>
        <h2 className="my-1 text-lg font-extrabold leading-tight group-hover:underline sm:text-2xl">
          {result?.id ? result.name : "Ruta de los Monigotes Gigantes"}
        </h2>
        <p className="text-sm">
          {result?.id ? result.address : "Ver mapa y fotos · 11 paradas"}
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
