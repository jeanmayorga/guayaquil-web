"use client";
import Image from "next/image";
import { CameraOff } from "lucide-react";
import { useState } from "react";
import type { Photo } from "@/lib/city/monigotes";

// Fotos editoriales servidas por su fuente. Se conserva el acceso a la
// ubicación aunque no esté disponible la galería externa.
export function PressPhoto({
  photo,
  small = false,
}: {
  photo: Photo;
  small?: boolean;
}) {
  const [failed, setFailed] = useState("");
  const src = (small && photo.thumbnail) || photo.src;
  return failed === src ? (
    <span
      className="absolute inset-0 grid place-items-center bg-[#144751] text-white"
      role="img"
      aria-label="Foto no disponible"
    >
      <CameraOff aria-hidden />
    </span>
  ) : (
    <Image
      fill
      unoptimized
      src={src}
      alt={photo.label + " · " + photo.credit}
      className="object-cover"
      onError={() => setFailed(src)}
    />
  );
}

export function PhotoCredit({ photo }: { photo: Photo }) {
  return (
    <a
      href={photo.source}
      target="_blank"
      rel="noopener noreferrer"
      className="sea inline-block py-1 text-sm underline underline-offset-2"
      aria-label={`Fuente de la foto de ${photo.label} · ${photo.credit}`}
    >
      {photo.credit}
    </a>
  );
}
