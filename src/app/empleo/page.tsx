import { Entries, Propose } from "@/components/Board";
import { Hero, LocalNav, Trail, localMeta } from "@/components/Local";
import { listings } from "@/lib/local/listings";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
const path = "/empleo",
  title = "Trabajo en Guayaquil",
  description =
    "Busca empleo en Guayaquil por sector, consulta bolsas de trabajo locales o publica una vacante con horario y remuneración. Postular es gratis.";
const image = "/block3.webp";
export const metadata = localMeta(
  path,
  "Trabajo en Guayaquil · Vacantes y primer empleo",
  description,
  image,
);
export const revalidate = 180;
const portals = [
  [
    "Bolsa de empleo ÉPICO",
    "Consulta el portal de empleo de ÉPICO y revisa los requisitos de cada convocatoria.",
    "https://bolsaempleo.epico.gob.ec/",
  ],
  [
    "Encuentra Empleo",
    "En la bolsa pública de Ecuador, busca las ofertas de Guayas y comprueba que el lugar de trabajo sea Guayaquil.",
    "https://encuentraempleo.trabajo.gob.ec/socioEmpleo-war/",
  ],
  [
    "Alumni ESPOL",
    "Si te graduaste en la ESPOL, consulta cómo acceder a su bolsa de empleo desde la sección de servicios.",
    "https://alumni.espol.edu.ec/servicios",
  ],
  [
    "Restaurantes · Eddy’s BBQ",
    "La cadena cuenta con un formulario para su equipo de Guayaquil. Comprueba las áreas y las condiciones antes de enviar tus datos.",
    "https://www.eddysbbq.com/trabajaeneddysgye",
  ],
];
export default async function Page() {
  const rows = await listings("empleo");
  return (
    <div className="wrap pb-10 pt-3">
      <Trail
        steps={[[path, title]]}
        description={description}
        items={portals.map(([name, , url]) => [url, name])}
      />
      <Hero
        title={title}
        image={image}
        tag="Oportunidades locales"
        intro="Busca tu primer empleo, una pasantía o un turno de fin de semana. Revisa las condiciones y postula directamente con la empresa."
      >
        <a
          href="#registrar"
          className="mt-5 inline-flex rounded-full bg-[#ffdc89] px-5 py-3 font-bold text-[#19352f]"
        >
          Publicar una vacante gratis ↓
        </a>
      </Hero>
      <LocalNav current={path} />
      <div className="mb-7 flex items-start gap-3 rounded-2xl bg-secondary p-5">
        <ShieldCheck className="sea shrink-0" />
        <p>
          Postular es gratis. Si te piden un depósito o datos bancarios, detén
          el contacto y{" "}
          <Link className="underline" href="/contacto">
            reporta el aviso
          </Link>
          . Guayaquil.app no recibe hojas de vida.
        </p>
      </div>
      <h2 className="section-title">Vacantes de la comunidad</h2>
      {rows.length ? (
        <Entries kind="empleo" rows={rows} />
      ) : (
        <p className="mt-3">
          Todavía no hay vacantes activas revisadas por el equipo. Puedes buscar
          en estos portales mientras llegan nuevas ofertas.
        </p>
      )}
      <h2 className="section-title mb-2 mt-9">
        Dónde buscar empleo en Guayaquil
      </h2>
      <p className="mb-5 text-muted-foreground">
        Estos enlaces llevan a portales externos. Consulta allí si hay puestos
        disponibles.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {portals.map(([name, body, url]) => (
          <article
            key={name}
            className="paper flex flex-col items-start gap-3 p-5"
          >
            <h3 className="text-2xl">
              <a
                className="hover:underline"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {name} <ArrowUpRight className="inline sea" size={20} />
              </a>
            </h3>
            <p>{body}</p>
          </article>
        ))}
      </div>
      <Propose kind="empleo" />
    </div>
  );
}
