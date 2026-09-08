import type { Metadata } from "next";
import { CheckCircle2, FileCheck2, LockKeyhole } from "lucide-react";

import { Container } from "@/components/container";
import { SenescytPortal } from "./senescyt-portal";

export const metadata: Metadata = {
  title: "Consultar títulos registrados y descargar PDF oficial",
  description:
    "Consulta títulos registrados en el portal oficial y descarga el PDF emitido por la institución.",
  alternates: { canonical: "/consulta-titulos" },
  robots: { index: true, follow: true },
};

const steps = [
  "Ingresa los apellidos o el número de identificación en el portal oficial.",
  "Escribe manualmente el código CAPTCHA y selecciona Buscar.",
  "En el resultado, abre Más información y descarga o imprime el PDF oficial.",
];

export default function ConsultaTitulosPage() {
  return (
    <Container>
      <main className="mx-auto max-w-6xl pb-12">
        <div className="mb-8 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
            <FileCheck2 className="h-3.5 w-3.5 text-cyan-600" />
            Documento emitido por el organismo oficial
          </span>
          <h1 className="mt-4 text-balance text-3xl font-bold tracking-tight md:text-5xl">
            Consulta y descarga el PDF oficial de títulos registrados
          </h1>
          <p className="mt-4 text-balance leading-relaxed text-muted-foreground md:text-lg">
            Completa la consulta directamente en el portal institucional. El
            CAPTCHA, los datos ingresados y el PDF se procesan en el sitio
            oficial; Guayaquil.app no recibe ni almacena esa información.
          </p>
        </div>

        <section
          aria-labelledby="como-funciona"
          className="mb-6 grid gap-3 rounded-2xl border bg-background p-5 shadow-sm md:grid-cols-3"
        >
          <h2 id="como-funciona" className="sr-only">
            Cómo realizar la consulta
          </h2>
          {steps.map((step, index) => (
            <div key={step} className="flex gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-600" />
              <p className="text-sm leading-relaxed">
                <span className="font-semibold">Paso {index + 1}.</span>{" "}
                {step}
              </p>
            </div>
          ))}
        </section>

        <div className="mb-6 flex gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-950 dark:border-cyan-900 dark:bg-cyan-950/40 dark:text-cyan-100">
          <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            Verifica que el documento descargado conserve los logotipos, firmas
            y datos del organismo antes de incorporarlo a un expediente de
            auditoría. No modifiques ni reconstruyas el PDF.
          </p>
        </div>

        <SenescytPortal />

        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Guayaquil.app es un sitio independiente y no representa a SENESCYT ni
          al Ministerio de Educación, Deporte y Cultura. La disponibilidad y el
          contenido del servicio dependen del portal institucional.
        </p>
      </main>
    </Container>
  );
}
