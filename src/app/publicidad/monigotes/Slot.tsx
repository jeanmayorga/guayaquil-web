"use client";
import { useEffect, useState } from "react";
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
      className="paper flex items-center gap-3 p-3 text-sm"
      href={adLink(link)}
      target="_blank"
      rel="noopener noreferrer sponsored"
    >
      <Image
        width={60}
        height={60}
        unoptimized
        className="size-14 rounded-xl object-contain"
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
      className="sea my-2 flex min-h-12 flex-wrap items-center justify-center gap-x-3 rounded-xl border border-dashed border-current bg-accent px-2 py-1 text-sm"
    >
      <strong>Tu publicidad aquí ↗</strong>
      <span className="text-xs">Ver estadísticas y precio</span>
    </Link>
  );
}
