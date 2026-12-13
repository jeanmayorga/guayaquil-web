"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

export function FilmPicker({
  films,
  title,
  label,
}: {
  films: { title: string; name: string; href: string }[];
  title: string;
  label: string;
}) {
  const router = useRouter();
  return (
    <div className="relative w-fit max-w-full rounded-lg focus-within:ring-2 focus-within:ring-[#ffdb96]">
      <h1 className="flex items-center gap-3 break-words text-xl font-extrabold leading-tight sm:text-3xl">
        {label}
        {films.length > 1 && (
          <ChevronDown
            size={24}
            className="shrink-0 text-[#ffdb96]"
            aria-hidden
          />
        )}
      </h1>
      {films.length > 1 && (
        <select
          aria-label="Cambiar película"
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          value={title}
          onChange={(event) => {
            const film = films.find((f) => f.title === event.target.value);
            if (film) router.push(film.href, { scroll: false });
          }}
        >
          {films.map((film) => (
            <option key={film.title} value={film.title}>
              {film.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
