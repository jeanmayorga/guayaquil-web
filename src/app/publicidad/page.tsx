import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { localMeta, Trail } from "@/components/Local";
import { AdForm } from "./AdForm";
const title = "Publicidad en Guayaquil",
  description =
    "Compra un espacio publicitario en Guayaquil.app por $100 durante 30 días. Elige un barrio, una ruta o una sección, revisa tu anuncio y paga con PayPhone.";
export const metadata = localMeta(
  "/publicidad",
  title + " · Anuncia tu negocio por $100",
  description,
);
export default function Page() {
  return (
    <div className="wrap google-auto-adsense-exclude pb-14 pt-3" id="editor">
      <Trail
        steps={[
          ["/negocios", "Negocios"],
          ["/publicidad", title],
        ]}
        description={description}
      />
      <header className="my-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">Publicidad en Guayaquil</p>
          <h1 className="page-title">Elige tu espacio publicitario</h1>
        </div>
        <div className="rounded-2xl bg-[#0b3b3c] px-5 py-3 text-[#fffceb]">
          <strong className="display text-2xl">$100 por 30 días</strong>
          <p className="text-sm">Pago único · IVA incluido</p>
        </div>
      </header>
      <p className="mb-6 max-w-3xl text-lg">
        Tu anuncio de texto aparecerá junto al contenido que elijas. Puedes
        compartir ese espacio con otras marcas. La publicidad no cambia las
        votaciones ni el orden de las recomendaciones.
      </p>
      <Suspense
        fallback={<p role="status">Cargando los espacios disponibles…</p>}
      >
        <AdForm />
      </Suspense>
      <div className="mt-6 flex flex-wrap items-center gap-5">
        <Link className="link-more" href="/negocios">
          <ArrowLeft size={17} />
          Volver a Negocios
        </Link>
        <Link className="link-more" href="/negocios#solicitudes">
          Mis solicitudes
        </Link>
        <Link className="link-more" href="/espacios#pedidos">
          Mis compras
        </Link>
      </div>
    </div>
  );
}
