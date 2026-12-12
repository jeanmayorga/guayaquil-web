"use client";

import { useState } from "react";
import { Poster } from "./Poster";

export function Gallery({ name, images }: { name: string; images: string[] }) {
  const [selected, setSelected] = useState(0);
  return (
    <div className="min-w-0 self-start">
      <div className="relative isolate aspect-video overflow-hidden rounded-3xl bg-[#0b303c]">
        <Poster
          key={images[selected]}
          src={images[selected]}
          alt={name + ", imagen " + (selected + 1)}
          detail
        />
      </div>
      <div
        className="mt-3 flex gap-2"
        role="group"
        aria-label="Fotos del evento"
      >
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            aria-pressed={selected === i}
            aria-label={"Ver imagen " + (i + 1)}
            onClick={() => setSelected(i)}
            className="relative aspect-square w-1/6 max-w-20 overflow-hidden rounded-xl border-2 border-transparent aria-pressed:border-[var(--sea)]"
          >
            <Poster src={src} />
          </button>
        ))}
      </div>
    </div>
  );
}
