import Image from "next/image";
import {
  ArrowUp,
  CalendarDays,
  Compass,
  Heart,
  Plus,
  UserRound,
  Store,
} from "lucide-react";
import { FooterGroup } from "./FooterGroup";
import { IntentLink as Link } from "./IntentLink";
import { Logo } from "./Logo";
import { discover, events, tickets, publish, account } from "./navigation";

const columns = [
  {
    title: "Eventos",
    icon: <CalendarDays size={20} className="text-[#ff9065]" aria-hidden />,
    links: [
      ...events,
      { href: "/cine", label: "Cartelera de cine" },
      { href: "/planes/lugares", label: "Escenarios" },
    ],
  },
  {
    title: "Descubrir",
    icon: <Compass size={20} className="text-[#64e3cd]" aria-hidden />,
    links: [
      ...discover,
      {
        href: "/sobre-guayaquil/guayaquil-en-un-dia",
        label: "Guayaquil en un día",
      },
      { href: "/sobre-guayaquil/gastronomia", label: "Gastronomía" },
    ],
  },
  {
    title: "Mi actividad",
    icon: <UserRound size={20} className="text-[#ffd17c]" aria-hidden />,
    links: [
      { href: "/mis-planes", label: "Mis planes" },
      ...tickets,
      ...account.filter(({ href }) => href !== "/login"),
    ],
  },
  {
    title: "Publicar",
    icon: <Store size={20} className="text-[#64e3cd]" aria-hidden />,
    links: [
      ...publish.filter(({ href }) => href !== "/publicar"),
      { href: "/negocios", label: "Negocios y publicidad" },
      { href: "/negocios/cartelera", label: "Crear cartelera semanal" },
    ],
    action: (
      <Link
        href="/publicar"
        className="mt-6 flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#8debd8] px-4 text-sm font-bold text-[#0b303c] transition-colors hover:bg-white sm:mt-4"
      >
        <Plus size={17} strokeWidth={2.5} aria-hidden /> Publicar mi evento
      </Link>
    ),
  },
];

export function Footer() {
  return (
    <footer className="site-footer google-auto-adsense-exclude">
      <div className="wrap">
        <div className="grid gap-6 pb-7 pt-9 sm:gap-9 sm:py-10 xl:grid-cols-[1fr_3.6fr] lg:py-12">
          <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left xl:flex-col xl:items-start">
            <div>
              <Link
                href="/"
                className="inline-block align-top"
                aria-label="Guayaquil.app, inicio"
              >
                <Logo />
              </Link>
              <p className="mt-3 max-w-72 text-balance text-[15px] leading-relaxed text-white/80">
                Agenda cultural y guía independiente de Guayaquil y sus
                alrededores.
              </p>
            </div>
            <Image
              src="/guayaquil-faro.svg"
              width={320}
              height={150}
              alt=""
              className="h-auto w-60 sm:w-72 xl:w-full xl:max-w-80"
            />
          </div>
          <nav
            aria-label="Pie de página"
            className="border-t border-white/15 sm:grid sm:grid-cols-2 sm:gap-6 sm:border-0 lg:grid-cols-4"
          >
            {columns.map(({ title, icon, links, action }) => (
              <div key={title}>
                <FooterGroup title={title} icon={icon}>
                  {links.map(({ href, label }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        className="footer-link min-h-11 max-sm:w-full sm:min-h-8"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </FooterGroup>
                {action}
              </div>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4 border-t border-white/15 py-5 text-[13px] text-white/75 sm:justify-between">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 max-sm:order-last sm:flex-col sm:items-start lg:flex-row lg:items-center">
            <span>© {new Date().getFullYear()} Guayaquil.app</span>
            <span className="inline-flex items-center gap-1">
              Hecho con{" "}
              <Heart
                size={14}
                fill="currentColor"
                className="text-[#ff8051]"
                role="img"
                aria-label="amor"
              />{" "}
              en Guayaquil, Ecuador
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-5 sm:ml-auto">
            <Link className="footer-link min-h-11" href="/quienes-somos">
              Quiénes somos
            </Link>
            <Link className="footer-link min-h-11" href="/contacto">
              Contacto
            </Link>
            <Link
              className="footer-link min-h-11"
              href="/politica-de-privacidad"
            >
              Privacidad
            </Link>
            <Link className="footer-link min-h-11" href="/terminos">
              Términos de uso
            </Link>
          </div>
          <a
            className="group flex min-h-11 items-center gap-2 font-bold text-white"
            href="#top"
          >
            <span className="max-[375px]:sr-only">Volver arriba</span>
            <span className="grid size-9 place-items-center rounded-full border border-white/30 transition-colors group-hover:bg-white/15 max-[375px]:size-11">
              <ArrowUp size={18} aria-hidden />
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
