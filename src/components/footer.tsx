import Image from "next/image";
import {
  ArrowUp,
  CalendarDays,
  Compass,
  Heart,
  Plus,
  Users,
} from "lucide-react";
import { FooterGroup } from "./FooterGroup";
import { IntentLink as Link } from "./IntentLink";
import { Logo } from "./Logo";

const columns = [
  {
    title: "Agenda",
    icon: <CalendarDays size={20} className="text-[#ff9065]" aria-hidden />,
    links: [
      ["/events", "Todos los eventos"],
      ["/planes/hoy", "Hoy en Guayaquil"],
      ["/planes/fin-de-semana", "Fin de semana"],
      ["/planes/gratis", "Planes gratis"],
      ["/planes/conciertos", "Conciertos"],
      ["/cine", "Cartelera de cine"],
      ["/futbol", "Fútbol"],
    ],
  },
  {
    title: "La ciudad",
    icon: <Compass size={20} className="text-[#64e3cd]" aria-hidden />,
    links: [
      ["/descubrir", "Descubrir planes"],
      ["/armar-plan", "Arma tu plan"],
      ["/sobre-guayaquil", "Guía de Guayaquil"],
      ["/sobre-guayaquil/guayaquil-en-un-dia", "Guayaquil en un día"],
      ["/comer", "Dónde comer"],
      ["/sobre-guayaquil/gastronomia", "Gastronomía"],
      ["/planes/lugares", "Escenarios"],
    ],
  },
  {
    title: "Comunidad",
    icon: <Users size={20} className="text-[#ffd17c]" aria-hidden />,
    links: [
      ["/mis-planes", "Mis planes"],
      ["/tickets", "Tickets en venta"],
      ["/tickets/vender", "Vender mis tickets"],
      ["/invitaciones", "Invitaciones digitales"],
      ["/servicios", "Servicios para negocios"],
      ["/espacios", "Comprar un espacio"],
      ["/espacios#pedidos", "Mis compras e invitados"],
      ["/negocios", "Negocios y publicidad"],
      ["/negocios/cartelera", "Crear cartelera semanal"],
      ["/quienes-somos", "Quiénes somos"],
      ["/contacto", "Contacto"],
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
        <div className="grid gap-6 pb-7 pt-9 sm:gap-9 sm:py-10 lg:grid-cols-[1fr_2.2fr] lg:py-12">
          <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left lg:flex-col lg:items-start">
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
              className="h-auto w-60 sm:w-72 lg:w-full lg:max-w-80"
            />
          </div>
          <nav
            aria-label="Pie de página"
            className="border-t border-white/15 sm:flex sm:justify-between sm:gap-4 sm:border-0"
          >
            {columns.map(({ title, icon, links, action }) => (
              <div key={title}>
                <FooterGroup title={title} icon={icon}>
                  {links.map(([url, label]) => (
                    <li key={url}>
                      <Link
                        href={url}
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
          <div className="flex items-center gap-5 sm:ml-auto">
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
