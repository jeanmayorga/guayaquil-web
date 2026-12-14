import { Moods } from "./descubrir/CityNav";
import { cityData } from "@/lib/city/data";
import {
  Clapperboard,
  Utensils,
  Compass,
  LocateFixed,
  BadgePercent,
} from "lucide-react";
import { TicketBanner } from "./tickets/TicketBanner";
import Image from "next/image";
import {
  ArrowRight,
  CalendarDays,
  Search,
  Ticket,
  Sun,
  Music2,
  Drama,
  Moon,
  Dumbbell,
  Users,
  Mic2,
  Paintbrush,
  Palette,
  CalendarRange,
  Sparkles,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { IntentLink } from "@/components/IntentLink";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import { JsonLd } from "@/components/json-ld";
import { GuideCards } from "@/components/GuideCards";
import { upcomingCards } from "./events/listing";
import { Cards } from "./events/components/EventItem";
import { categories, heading } from "./events/discover";
import { eventDate, localNow } from "./events/calendar";

export const revalidate = 300;
export const metadata = { alternates: { canonical: "/" } };
const icons = [Music2, Drama, Palette, Moon, Dumbbell, Users, Paintbrush, Mic2];
const shortcuts = [
  { url: "/hoy", icon: Sparkles, label: "¿Qué hacemos hoy?" },
  { url: "/hoy?ver=cerca", icon: LocateFixed, label: "Cerca de mí" },
  { url: "/hoy?ver=promos", icon: BadgePercent, label: "Promos de hoy" },
  { url: "/descubrir", icon: Compass, label: "Descubrir" },
  { url: "/cine", icon: Clapperboard, label: "Cine" },
  { url: "/comer", icon: Utensils, label: "Dónde comer" },
  { url: "/planes/hoy", icon: Sun, label: "Hoy" },
  { url: "/planes/fin-de-semana", icon: CalendarRange, label: "Fin de semana" },
  { url: "/planes/gratis", icon: Ticket, label: "Gratis" },
  { url: "/planes/conciertos", icon: Music2, label: "Conciertos" },
  { url: "/futbol", icon: Trophy, label: "Fútbol" },
  { url: "#nuevos", icon: Sparkles, label: "Recién añadidos" },
];
const picks = [
  /da pawn/i,
  /cuento de navidad/i,
  /pura salsa/i,
  /cascanue/i,
  /jazz en las/i,
  /rels b/i,
  /budokan/i,
];

export default async function Home() {
  const now = localNow();
  const [all, city] = await Promise.all([upcomingCards(now), cityData()]);
  const rows = all.filter(
    (e) => !["postponed", "sold_out"].includes(e.sale_status ?? ""),
  );
  const paid = rows
    .filter((e) =>
      city.ads.some((a) => a.target === e.slug && a.product === "home"),
    )
    .slice(0, 4);
  const selected = new Map<string, (typeof rows)[number]>();
  for (const rule of picks) {
    const pick = rows.find((e) => rule.test(e.name));
    if (pick) selected.set(heading(pick.name), pick);
  }
  for (const event of rows)
    if (!selected.has(heading(event.name)))
      selected.set(heading(event.name), event);
  const featured = [...selected.values()].slice(0, 4);
  const latest = rows
    .filter((e) => !featured.some((f) => heading(e.name) === heading(f.name)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 4);
  return (
    <div className="wrap">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Guayaquil.app",
          url: "https://www.guayaquil.app/",
        }}
      />
      <section className="river google-auto-adsense-exclude">
        <div className="river-art">
          <Image
            src="/guayaquil-rio.png"
            preload
            fill
            alt="Ilustración del cerro Santa Ana a orillas del río Guayas"
            sizes="(max-width:640px) 91vw, (max-width:1340px) 67vw, 891px"
          />
        </div>
        <div className="hero-copy">
          <p className="eyebrow mb-5 !text-[#075851]">
            <CalendarDays size={17} />
            {format(eventDate(now), "EEEE d 'de' MMMM", { locale: es })}
          </p>
          <h1>
            ¿Qué hacer en
            <br />
            <span className="relative">
              Guayaquil?
              <svg
                viewBox="0 0 300 14"
                className="absolute -bottom-2 left-[3%] w-4/5"
                aria-hidden="true"
              >
                <path
                  fill="#f75f30"
                  d="M1 11Q113 -6 288 5Q304 9 292 10Q147 5 4 14Z"
                />
              </svg>
            </span>
          </h1>
          <form className="hero-search mt-9" action="/descubrir" role="search">
            <Search size={21} aria-hidden />
            <input
              aria-label="Buscar eventos o lugares"
              name="q"
              maxLength={120}
              type="search"
              placeholder="Evento, película o lugar"
            />
            <button aria-label="Buscar">
              <ArrowRight size={23} />
            </button>
          </form>
        </div>
      </section>
      <nav
        className="mt-5 flex flex-wrap gap-2 sm:gap-3"
        aria-label="Explorar la agenda"
      >
        {shortcuts.map(({ url, icon: Icon, label }) => (
          <IntentLink key={url} href={url} className="chip">
            <Icon className="sea" size={17} />
            {label}
          </IntentLink>
        ))}
      </nav>
      <section className="mt-10 md:mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Planes destacados</h2>
          <Link href="/events" className="link-more">
            Ver agenda <ArrowRight size={17} />
          </Link>
        </div>
        {featured.length ? (
          <Cards now={now} rows={featured} />
        ) : (
          <Link className="link-more" href="/sobre-guayaquil">
            Descubre sitios para visitar esta semana <ArrowRight size={18} />
          </Link>
        )}
      </section>
      <Moods />
      <section className="mt-10 flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-secondary p-6 md:p-8">
        <div>
          <p className="eyebrow mb-2">
            <Sparkles size={16} />
            Para anfitriones y negocios
          </p>
          <h2 className="text-2xl">¿Qué estás organizando?</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link className="pill" href="/invitaciones">
            Crear una invitación <ArrowRight size={16} />
          </Link>
          <Link className="chip" href="/servicios">
            Servicios para negocios
          </Link>
          <Link className="chip" href="/espacios">
            Destacar mi evento o local
          </Link>
        </div>
      </section>
      {!!paid.length && (
        <section className="my-9">
          <h2 className="section-title mb-5">Publicidad · En portada</h2>
          <Cards rows={paid} now={now} />
        </section>
      )}
      <TicketBanner />
      <section className="mt-14 rounded-[24px] bg-secondary p-6 sm:p-9">
        <h2 className="section-title mb-6">Explora por categoría</h2>
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-8">
          {Object.entries(categories).map(([key, label], i) => {
            const Icon = icons[i];
            return (
              <IntentLink
                key={key}
                className="flex flex-col items-center gap-2 text-center text-sm font-bold hover:underline"
                href={"/events?categoria=" + key}
              >
                <Icon size={30} strokeWidth={1.65} className="sea" />
                {label}
              </IntentLink>
            );
          })}
        </div>
      </section>
      {latest.length > 0 && (
        <section id="nuevos" className="mt-14 scroll-mt-6">
          <h2 className="section-title mb-5">Recién añadidos</h2>
          <Cards now={now} rows={latest} initialPosters={0} />
        </section>
      )}
      <section className="mt-14">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Paseos por la ciudad</h2>
          <Link href="/sobre-guayaquil" className="link-more">
            Ver guía <ArrowRight size={18} />
          </Link>
        </div>
        <GuideCards />
      </section>
    </div>
  );
}
