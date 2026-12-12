import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/container";

export const metadata = {
  title: "Mercado del Río cerró sus puertas",
  description:
    "Alternativas para comer cerca del Malecón 2000 tras el cierre del Mercado del Río.",
  alternates: { canonical: "/sobre-guayaquil/mercado-del-rio" },
};

export default function MercadoDelRioPage() {
  return (
    <Container>
      <article>
        <Link href="/sobre-guayaquil" className="link-more mb-6">
          <ArrowLeft size={17} aria-hidden /> Guía de la ciudad
        </Link>
        <h1>El Mercado del Río cerró sus puertas</h1>
        <p className="text-lg text-muted-foreground">
          El mercado gastronómico del Malecón 2000{" "}
          <a
            className="sea underline"
            href="https://www.primicias.ec/guayaquil/explicacion-cierre-resaca-mercado-rio-tradicionales-espacios-gastronomicos-malecon-simon-bolivar-guayaquil-129304/"
          >
            anunció su cierre en 2026
          </a>
          . Si buscas dónde comer durante tu paseo, sal del malecón por la calle
          Imbabura y sigue hasta los cafés y restaurantes de la calle Panamá.
        </p>
        <div className="mt-6 flex flex-wrap gap-5">
          <Link className="pill" href="/sobre-guayaquil/calle-panama">
            Cómo llegar a la calle Panamá <ArrowRight size={17} aria-hidden />
          </Link>
          <Link className="link-more" href="/sobre-guayaquil/gastronomia">
            Qué comer en Guayaquil <ArrowRight size={17} aria-hidden />
          </Link>
        </div>
      </article>
    </Container>
  );
}
