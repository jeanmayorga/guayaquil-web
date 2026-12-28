"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, Megaphone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { adLink, end, salesEnd, type RouteAd } from "@/lib/local/monigotes-ad";
export const endpoint = "/api/monigotes-publicidad";
export function useSlot() {
  const [slot, set] = useState<RouteAd>();
  useEffect(() => {
    let active = true;
    async function load() {
      if (Date.now() >= end) {
        set({ state: "closed" });
        return;
      }
      try {
        const r = await fetch(endpoint, { cache: "no-store" });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (active) set(data);
      } catch {
        if (active) set(undefined);
      }
    }
    load();
    const timer = setInterval(load, 60000);
    window.addEventListener("pageshow", load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("pageshow", load);
    };
  }, []);
  return slot;
}
export function Creative({
  title,
  link,
  image,
}: Pick<RouteAd, "title" | "link" | "image">) {
  if (!link || !image || !adLink(link)) return null;
  return (
    <a
      className="paper my-3 flex min-h-28 items-center gap-4 p-4 text-base sm:min-h-36 sm:gap-6 sm:p-5 sm:text-xl"
      href={adLink(link)}
      target="_blank"
      rel="noopener noreferrer sponsored"
    >
      <Image
        width={104}
        height={104}
        unoptimized
        className="size-20 sm:size-26 rounded-xl object-contain"
        src={"data:image/webp;base64," + image}
        alt=""
      />
      <span className="min-w-0 break-words">
        <small className="sea block font-bold uppercase">Publicidad ↗</small>
        <strong>{title}</strong>
      </span>
    </a>
  );
}
export function Slot() {
  const slot = useSlot();
  if (!slot || Date.now() >= end) return null;
  if (slot.state === "paid") return <Creative {...slot} />;
  if (slot.state !== "available" || Date.now() >= salesEnd) return null;
  return (
    <Link
      prefetch={false}
      href="/publicidad/monigotes"
      className="group my-3 flex min-h-28 items-center justify-center gap-3 rounded-2xl bg-[#063e43] px-3 py-4 text-white transition-colors hover:bg-[#065756] sm:min-h-36 sm:gap-6"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#ffdb7e] text-[#063e43] sm:size-16">
        <Megaphone className="size-6 sm:size-8" aria-hidden />
      </span>
      <span>
        <strong className="block text-lg leading-tight min-[370px]:text-xl sm:text-3xl">
          Tu publicidad aquí
        </strong>
        <span className="mt-1 block text-sm text-teal-100 sm:text-base">
          Ver estadísticas y precio
        </span>
      </span>
      <ArrowUpRight aria-hidden className="size-6 shrink-0 sm:size-8" />
    </Link>
  );
}
