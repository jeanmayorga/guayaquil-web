"use client";

import { useState } from "react";
import { ExternalLink, LoaderCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

const SENESCYT_TITLES_URL =
  "https://titulos-edusuperior.minedec.gob.ec/consulta-titulos-web/faces/vista/consulta/consulta.xhtml";

export function SenescytPortal() {
  const [key, setKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const reload = () => {
    setIsLoading(true);
    setKey((currentKey) => currentKey + 1);
  };

  return (
    <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
      <div className="flex flex-col gap-3 border-b bg-muted/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium">Portal oficial de títulos</p>
          <p className="text-xs text-muted-foreground">
            Ministerio de Educación, Deporte y Cultura
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={reload}>
            <RefreshCw />
            Reiniciar consulta
          </Button>
          <Button asChild size="sm">
            <a
              href={SENESCYT_TITLES_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink />
              Abrir en otra pestaña
            </a>
          </Button>
        </div>
      </div>

      <div className="relative min-h-[720px] bg-white">
        {isLoading ? (
          <div
            className="absolute inset-0 z-10 flex items-center justify-center bg-white text-slate-700"
            role="status"
          >
            <div className="flex items-center gap-2 text-sm">
              <LoaderCircle className="h-5 w-5 animate-spin" />
              Cargando el portal oficial…
            </div>
          </div>
        ) : null}
        <iframe
          key={key}
          title="Consulta oficial de títulos registrados"
          src={SENESCYT_TITLES_URL}
          className="h-[720px] w-full bg-white"
          referrerPolicy="no-referrer"
          sandbox="allow-downloads allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
          onLoad={() => setIsLoading(false)}
        />
      </div>
    </div>
  );
}
