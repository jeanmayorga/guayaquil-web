import { IntentLink as Link } from "./IntentLink";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export const guide = [
  [
    "las-penas-cerro-santa-ana",
    "Las Peñas y el cerro Santa Ana",
    "/block2.jpg",
  ],
  ["puerto-santa-ana", "Puerto Santa Ana", "/block3.webp"],
  ["guayaquil-en-un-dia", "Guayaquil en un día", "/block1.webp"],
];
export function GuideCards({ rows = guide }: { rows?: string[][] }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {rows.map(([slug, title, image]) => (
        <Link
          href={"/sobre-guayaquil/" + slug}
          key={slug}
          className="group relative isolate flex aspect-[1.6] items-end overflow-hidden rounded-[20px] bg-[#0b303c] p-5 text-white"
        >
          <Image
            src={image}
            alt=""
            fill
            className="-z-20 object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width:767px) 92vw,395px"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#031921]/95 via-[#031921]/20 to-transparent" />
          <h3 className="flex w-full items-end justify-between gap-3 text-2xl">
            {title}
            <ArrowUpRight className="shrink-0" />
          </h3>
        </Link>
      ))}
    </div>
  );
}
