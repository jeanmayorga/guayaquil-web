import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { localMeta, Trail } from "@/components/Local";
import { AdForm } from "./AdForm";
const title = "Anuncia tu negocio en Guayaquil",
  description =
    "Publica tu anuncio en Guayaquil.app por $100 durante 30 días, IVA incluido. Elige un barrio, una ruta o una categoría y paga con PayPhone tras la aprobación.";
export const metadata = localMeta(
  "/publicidad",
  title + " · $100 por 30 días",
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
        <div className="max-w-3xl">
          <p className="eyebrow mb-3">Publicidad local</p>
          <h1 className="page-title">{title}</h1>
        </div>
        <div className="rounded-2xl bg-[#0b3b3c] px-5 py-3 text-[#fffceb]">
          <strong className="display text-2xl">$100 por 30 días</strong>
          <p className="text-sm">Pago único · IVA incluido</p>
        </div>
      </header>
      <p className="mb-6 max-w-3xl text-lg">
        Elige el barrio, la ruta o la categoría donde quieres aparecer y llega a
        quienes buscan qué hacer en Guayaquil.
      </p>
      <Suspense
        fallback={<p role="status">Cargando los espacios disponibles…</p>}
      >
        <AdForm />
      </Suspense>
      <p className="mt-5 max-w-3xl text-sm text-muted-foreground">
        Tu anuncio de texto llevará la etiqueta «Publicidad» y podrá compartir
        espacio con otras marcas. Los anuncios no cambian los votos ni el orden
        de las recomendaciones.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-5">
        <Link className="link-more" href="/negocios">
          <ArrowLeft size={17} />
          Volver a Negocios
        </Link>
        <Link className="link-more" href="/negocios#solicitudes">
          Mis anuncios
        </Link>
        <Link className="link-more" href="/espacios#pedidos">
          Mis compras
        </Link>
      </div>
    </div>
  );
}
