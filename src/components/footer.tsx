import { IntentLink as Link } from "./IntentLink";
import { Logo } from "./Logo";

const columns = [
  {
    title: "Agenda",
    links: [
      ["/events", "Todos los eventos"],
      ["/planes/hoy", "Hoy en Guayaquil"],
      ["/planes/fin-de-semana", "Fin de semana"],
      ["/planes/gratis", "Planes gratis"],
      ["/planes/conciertos", "Conciertos"],
      ["/futbol", "Fútbol"],
      ["/tickets", "Tickets en venta"],
      ["/tickets/vender", "Vender mis tickets"],
    ],
  },
  {
    title: "La ciudad",
    links: [
      ["/sobre-guayaquil", "Guía de Guayaquil"],
      ["/planes/lugares", "Escenarios"],
      ["/sobre-guayaquil/gastronomia", "Gastronomía"],
      ["/sobre-guayaquil/guayaquil-en-un-dia", "Guayaquil en un día"],
    ],
  },
  {
    title: "Guayaquil.app",
    links: [
      ["/quienes-somos", "Quiénes somos"],
      ["/publicar", "Publicar mi evento"],
      ["/contacto", "Contacto"],
      ["/politica-de-privacidad", "Privacidad"],
      ["/terminos", "Términos de uso"],
    ],
  },
];

export function Footer() {
  return (
    <footer className="site-footer google-auto-adsense-exclude">
      <div className="wrap">
        <div className="grid grid-cols-2 gap-8 py-12 md:grid-cols-[1.65fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/">
              <Logo mono />
            </Link>
            <p className="mt-4 max-w-60 text-sm leading-relaxed text-white/75">
              Agenda cultural y guía independiente de Guayaquil y sus
              alrededores.
            </p>
          </div>
          {columns.map((c) => (
            <div key={c.title}>
              <h2 className="mb-4 text-base font-bold">{c.title}</h2>
              <ul className="space-y-2 text-sm text-white/80">
                {c.links.map(([url, label]) => (
                  <li key={url}>
                    <Link href={url} className="hover:underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/20 py-6 text-xs text-white/70">
          © {new Date().getFullYear()} Guayaquil.app · Hecho en Guayaquil,
          Ecuador
        </div>
      </div>
    </footer>
  );
}
