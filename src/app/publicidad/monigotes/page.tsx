import Link from "next/link";
import { routeSpace } from "@/lib/local/monigotes-ad";
import { Offer } from "./Offer";
export const metadata = {
  title: "Publicidad en la Ruta de los Monigotes 2026",
  robots: { index: false },
};
export default function Page() {
  return (
    <div className="wrap google-auto-adsense-exclude max-w-3xl space-y-6 py-6">
      <Link href={routeSpace.path} className="link-more">
        ← Volver al mapa
      </Link>
      <h1 className="page-title">Tu marca en la Ruta de los Monigotes</h1>
      <p className="text-lg">
        Un solo anunciante debajo del mapa. Tu logo, un mensaje y un enlace a
        WhatsApp o a tu sitio web.
      </p>
      <section className="paper p-5">
        <h2 className="text-xl font-bold">
          La ruta en Google · 25 al 27 de diciembre de 2026
        </h2>
        <div className="my-4 grid grid-cols-2 gap-4">
          {[
            ["1.328", "Clics hacia la ruta"],
            ["7.961", "Apariciones en búsquedas"],
            ["16,68 %", "Porcentaje de clics"],
            ["3,02", "Posición media"],
          ].map(([n, label]) => (
            <div key={label}>
              <strong className="sea block text-2xl">{n}</strong>
              {label}
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Datos de Google Search Console para la ruta de los monigotes. Datos
          preliminares del día 27. Las apariciones corresponden a resultados de
          búsqueda. No garantizan vistas del anuncio ni ventas.
        </p>
      </section>
      <Offer />
    </div>
  );
}
