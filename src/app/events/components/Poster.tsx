"use client";
import Image from "next/image";
import { useState } from "react";

export function Poster({
  src,
  alt = "",
  detail = false,
}: {
  src: string;
  alt?: string;
  detail?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <Image
      src={!src || failed ? "/guayaquil-rio.png" : src}
      alt={alt}
      unoptimized={
        src?.startsWith("/api/afiches/") ||
        src?.startsWith("https://i.imgur.com/")
      }
      referrerPolicy="no-referrer"
      fill
      sizes={
        detail
          ? "(min-width:900px) 55vw, 95vw"
          : "(max-width:520px) 92vw,(max-width:800px) 46vw,(max-width:1023px) 31vw,295px"
      }
      preload={detail}
      className={
        detail &&
        !failed &&
        src &&
        !src.startsWith("/estadios/") &&
        src !== "/encendido-navidad.webp"
          ? "object-contain"
          : "object-cover"
      }
      onError={() => setFailed(true)}
    />
  );
}
