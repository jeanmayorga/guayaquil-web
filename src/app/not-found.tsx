import Link from "next/link";
import Image from "next/image";
export default function NotFound() {
  return (
    <div className="wrap">
      <div className="river">
        <div className="river-art">
          <Image src="/guayaquil-rio.png" alt="" fill sizes="900px" />
        </div>
        <section className="hero-copy">
          <p className="eyebrow !text-[#075851]">Error 404</p>
          <h1 className="my-5 !text-4xl">Página no disponible</h1>
          <p className="mb-6 max-w-sm">
            El enlace pudo cambiar o la publicación se retiró. Consulta los
            eventos vigentes en la agenda.
          </p>
          <Link href="/eventos" className="pill">
            Ver eventos
          </Link>
        </section>
      </div>
    </div>
  );
}
