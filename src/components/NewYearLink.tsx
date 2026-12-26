import Link from "next/link";
import { PartyPopper, ArrowRight } from "lucide-react";
import { newYearPath, newYearSeason } from "@/lib/city/new-year";
export function NewYearLink({ now }: { now: string }) {
  if (!newYearSeason(now)) return null;
  return (
    <Link
      href={newYearPath}
      data-action="year_end_open"
      className="group my-4 flex items-center gap-3 rounded-2xl bg-[#ffdf9b] px-4 py-3 text-[#113741] sm:px-5"
    >
      <PartyPopper aria-hidden size={23} className="shrink-0" />
      <span className="flex flex-1 flex-wrap items-baseline gap-x-3">
        <strong className="font-extrabold group-hover:underline">
          Fin de año en Guayaquil
        </strong>
        <span className="text-sm">
          Cenas y fiestas del 31 · Madrugada del 1
        </span>
      </span>
      <ArrowRight size={18} aria-hidden className="shrink-0" />
    </Link>
  );
}
