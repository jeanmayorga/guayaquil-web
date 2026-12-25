import Link from "next/link";
import {
  Map,
  Clapperboard,
  Compass,
  Popcorn,
  Utensils,
  Heart,
  Users,
  CloudRain,
  Camera,
  Moon,
  Shuffle,
  Coins,
  Baby,
} from "lucide-react";
export const moods = [
  ["pareja", "En pareja", Heart],
  ["familias", "Con niños", Baby],
  ["economico", "Menos de $10", Coins],
  ["amigos", "Con amigos", Users],
  ["lluvia", "Si llueve", CloudRain],
  ["noche", "Esta noche", Moon],
  ["fotos", "Para fotos", Camera],
  ["azar", "Sorpréndeme", Shuffle],
] as const;
export function Moods() {
  return (
    <section className="mt-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">¿Qué te provoca hacer?</h2>
        <Link className="link-more" href="/armar-plan">
          <Map size={18} /> Armar una ruta
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
        {moods.map(([key, name, Icon], n) => (
          <Link
            key={key}
            prefetch={false}
            href={"/descubrir?tema=" + key}
            className="flex items-center gap-3 rounded-2xl border bg-card p-3 text-sm font-bold hover:border-[var(--sea)] max-lg:flex-col max-lg:gap-2 max-lg:text-center xl:flex-col xl:gap-2 xl:p-4"
          >
            <span
              className={
                "grid size-10 shrink-0 place-items-center rounded-full text-[#0c3840] " +
                [
                  "bg-[#ffd6c7]",
                  "bg-[#ffe8b7]",
                  "bg-[#ccefe4]",
                  "bg-[#d6eafa]",
                ][n % 4]
              }
            >
              <Icon size={21} />
            </span>
            {name}
          </Link>
        ))}
      </div>
    </section>
  );
}
export function CityNav({ current }: { current: string }) {
  return (
    <nav
      className="mb-6 flex flex-nowrap gap-1 sm:gap-2 max-sm:justify-between"
      aria-label="Descubre Guayaquil"
    >
      {(
        [
          ["descubrir", "Explorar", Compass],
          ["hoy", "Cena y cine", Popcorn],
          ["comer", "Dónde comer", Utensils],
          ["cine", "Cine", Clapperboard],
          ["armar-plan", "Armar una ruta", Map],
        ] as const
      ).map(([path, name, Icon]) => (
        <Link
          prefetch={false}
          key={path}
          href={"/" + path}
          className={
            "chip max-sm:!rounded-xl max-sm:!px-1 max-sm:justify-center max-sm:!text-xs max-sm:!gap-1 max-sm:flex-1 max-sm:flex-col max-sm:!py-2 max-sm:whitespace-nowrap " +
            (path === current ? "selected" : "")
          }
          aria-current={path === current ? "page" : undefined}
        >
          <Icon size={17} />
          <span className="hidden sm:inline">{name}</span>
          <span className="sm:hidden">
            {path === "armar-plan"
              ? "Mi ruta"
              : path === "comer"
                ? "Comer"
                : name}
          </span>
        </Link>
      ))}
    </nav>
  );
}
