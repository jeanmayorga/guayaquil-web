"use client";

import Image from "next/image";
import { Film } from "lucide-react";
import { useState } from "react";
import { posterUrl } from "@/lib/city/cinema-links";

export function Poster({
  id,
  srcOverride,
  title,
  priority = false,
}: {
  id?: string;
  srcOverride?: string;
  title: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState("");
  const src = srcOverride ?? posterUrl(id);
  return (
    <div className="relative grid aspect-[2/3] w-full place-items-center overflow-hidden rounded-xl bg-[#103947] text-[#ffdb96] shadow-md">
      {src && failed !== src ? (
        <Image
          fill
          unoptimized
          src={src}
          alt={"Afiche de " + title}
          onError={() => setFailed(src)}
          className="object-cover"
          referrerPolicy="no-referrer"
          loading={priority ? "eager" : "lazy"}
        />
      ) : (
        <Film className="size-10 -rotate-12" aria-hidden />
      )}
    </div>
  );
}
