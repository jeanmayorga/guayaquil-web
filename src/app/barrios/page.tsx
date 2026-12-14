import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { barrios } from "@/lib/local/barrios";
import {
  Contribute,
  Hero,
  LocalNav,
  localMeta,
  Trail,
} from "@/components/Local";
const title = "Barrios de Guayaquil",
  description =
    "Explora Guayaquil por sectores. Encuentra parques, mercados, historias, negocios y eventos en diez barrios, desde Las Peñas hasta el Guasmo.";
export const metadata = localMeta(
  "/barrios",
  title,
  description,
  "/block2.jpg",
);
export default function Page() {
  return (
    <div className="wrap pb-12 pt-3">
      <Trail
        steps={[["/barrios", title]]}
        items={barrios.map((b) => ["/barrios/" + b.slug, b.name])}
        description={description}
      />
      <Hero
        title={title}
        intro="¿Una vuelta por el mercado, un partido de vóley o una noche de música? Elige un barrio para descubrir sus historias y planear tu visita."
        tag="Mi barrio · Guía local"
        image="/block2.jpg"
      />
      <LocalNav current="/barrios" />
      <div className="grid gap-4 md:grid-cols-2">
        {barrios.map((b, i) => (
          <Link
            href={"/barrios/" + b.slug}
            key={b.slug}
            className="paper group flex items-center gap-4 p-5 transition-colors hover:border-current"
          >
            <span
              className="display grid size-12 shrink-0 place-items-center rounded-2xl text-2xl font-black text-[#0e3935]"
              style={{
                background: ["#ade4d6", "#ffe2a6", "#e0d9fa", "#ffbfab"][i % 4],
              }}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <p className="eyebrow">{b.zone}</p>
              <h2 className="my-1 text-2xl">{b.name}</h2>
              <p className="text-sm text-muted-foreground">{b.tag}</p>
            </div>
            <ArrowUpRight className="ml-auto shrink-0 transition-transform group-hover:-translate-y-1" />
          </Link>
        ))}
      </div>
      <Contribute />
    </div>
  );
}
