"use client";
import Image from "next/image";
import { CameraOff } from "lucide-react";
import { useState } from "react";
import type { Photo } from "@/lib/city/monigotes";

// Fotos editoriales servidas por la Alcaldía. Se conserva el acceso a la
// ubicación aunque no esté disponible la galería externa.
export function PressPhoto({
  photo,
  small = false,
}: {
  photo: Photo;
  small?: boolean;
}) {
  const [failed, setFailed] = useState("");
  const src = small ? photo.src.replace(/768x51[12]/, "300x200") : photo.src;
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
      alt={photo.label + " · Alcaldía de Guayaquil"}
      className="object-cover"
      onError={() => setFailed(src)}
    />
  );
}
