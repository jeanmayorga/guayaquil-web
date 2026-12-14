import { Suspense } from "react";
import Link from "next/link";
import { Payment } from "./Payment";
export const metadata = {
  title: "Pago de espacio publicitario",
  robots: { index: false, follow: false },
  referrer: "strict-origin" as const,
};
export default function Page() {
  return (
    <div className="wrap google-auto-adsense-exclude pb-12 pt-8">
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow mb-3">Guayaquil.app · Anunciantes</p>
        <h1 className="page-title mb-6">Tu espacio publicitario</h1>
        <Suspense fallback={<p>Consultando tu anuncio…</p>}>
          <Payment />
        </Suspense>
        <div className="mt-5 flex flex-wrap gap-5">
          <Link className="link-more" href="/negocios#solicitudes">
            Mis solicitudes
          </Link>
          <Link className="link-more" href="/espacios#pedidos">
            Mis compras
          </Link>
          <Link className="link-more" href="/contacto">
            Necesito ayuda
          </Link>
        </div>
      </div>
    </div>
  );
}
