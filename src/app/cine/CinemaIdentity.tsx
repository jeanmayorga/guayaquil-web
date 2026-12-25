import Image from "next/image";
import Link from "next/link";
import { MapPin, Navigation } from "lucide-react";
import { chain, fullCinema } from "@/lib/city/cinema-links";
import { cinemaPlace } from "@/lib/city/cinema-places";
import { venuePath } from "@/lib/city/cinema-venues";

// Archivos originales de las cadenas, servidos localmente para evitar solicitudes externas.
// supercines.com/assets/img/home/supercinesLogo.png y multicines.com.ec/assets/images/logo.png
export function ChainLogo({
  brand,
  small = false,
}: {
  brand: string;
  small?: boolean;
}) {
  const multi = brand === "Multicines";
  return (
    <span
      className={
        "inline-flex shrink-0 items-center justify-center rounded-md " +
        (small ? "h-[23px] w-[84px] px-1 " : "h-[30px] w-[110px] ") +
        (multi ? "bg-[#17213b]" : "bg-[#00599f]")
      }
    >
      <Image
        unoptimized
        className="h-auto"
        src={multi ? "/cine/multicines.png" : "/cine/supercines.png"}
        width={multi ? 88 : 100}
        height={multi ? 21 : 19}
        alt={brand}
      />
    </span>
  );
}

export function CinemaIdentity({
  cinema,
  km,
}: {
  cinema: string;
  km?: number;
}) {
  const { name, area, street, directions } = cinemaPlace(cinema);
  const label = fullCinema(cinema);
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <ChainLogo brand={chain(cinema)} />
        <a
          href={directions}
          aria-label={"Cómo llegar a " + label + " en Google Maps"}
          target="_blank"
          rel="noopener noreferrer"
          className="link-more min-h-11 text-sm"
        >
          <Navigation size={15} aria-hidden /> Cómo llegar
        </a>
      </div>
      <h3 className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 text-[21px] font-extrabold leading-tight">
        <Link
          prefetch={false}
          className="hover:underline"
          href={venuePath(cinema)}
          aria-label={label + (label.endsWith(name) ? "" : " · " + name)}
        >
          {name}
        </Link>
        {km !== undefined && (
          <span className="sea text-sm tabular-nums">
            {km < 0.1 ? "< 0,1" : km.toFixed(1).replace(".", ",")} km
          </span>
        )}
      </h3>
      <p className="mt-1 flex items-start gap-1.5 text-[13px] leading-5 text-muted-foreground">
        <MapPin aria-hidden size={15} className="mt-0.5 shrink-0" />
        <span>
          {area}
          {street && " · " + street}
        </span>
      </p>
    </div>
  );
}
