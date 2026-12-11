"use client";
import Link from "next/link";
export default function Page({ reset }: { reset: () => void }) {
  return (
    <div className="wrap py-16">
      <div className="paper mx-auto max-w-2xl p-9">
        <p className="eyebrow">Guayaquil.app</p>
        <h1 className="my-5 text-4xl">No se pudo cargar la página</h1>
        <p className="mb-6 text-muted-foreground">
          Puede que la conexión se haya interrumpido. Inténtalo de nuevo en unos
          segundos.
        </p>
        <button className="pill mr-4" onClick={() => reset()}>
          Reintentar
        </button>
        <Link className="link-more" href="/">
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
