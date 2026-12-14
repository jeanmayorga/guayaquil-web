import { Entries, Propose } from "@/components/Board";
import { Hero, LocalNav, Trail, localMeta } from "@/components/Local";
import { listings } from "@/lib/local/listings";
import {
  PawPrint,
  Trees,
  HeartHandshake,
  Search,
  ArrowUpRight,
} from "lucide-react";
const path = "/ayuda",
  title = "Guayaquil ayuda",
  description =
    "Encuentra opciones de voluntariado, adopción de animales y mingas en Guayaquil. Publica gratis un aviso de mascota perdida o una causa de tu barrio.";
const image = "/guia/salado.jpg";
export const metadata = localMeta(
  path,
  "Guayaquil ayuda · Voluntariado, mascotas y mingas",
  description,
  image,
);
export const revalidate = 180;
const guides = [
  {
    icon: HeartHandshake,
    title: "Voluntariado en el banco de alimentos",
    body: "Ofrece tu tiempo a Diakonía de forma individual o con tu equipo. Completa el formulario de la fundación para coordinar tu participación.",
    label: "Ofrecer mi tiempo",
    url: "https://bancodealimentosdiakonia.org/voluntariado/",
  },
  {
    icon: PawPrint,
    title: "Adopción responsable",
    body: "Conoce a perros y gatos del programa municipal Adoptamos Humanos. Consulta con el equipo de Proanimal los requisitos y la disponibilidad.",
    label: "Consultar adopciones",
    url: "https://proanimal.guayaquil.gob.ec/",
  },
  {
    icon: Trees,
    title: "Mingas por el estero y los parques",
    body: "Conoce el programa de voluntariado ambiental de Guayaquil y las acciones de recuperación de áreas verdes. Confirma con la organización la próxima jornada.",
    label: "Conocer el programa",
    url: "https://guayaquil.gob.ec/programa-voluntariado-ambiental-promueve-recuperacion-ecosistemas-guayaquil/",
  },
  {
    icon: Search,
    title: "¿Se perdió tu mascota?",
    body: "Describe el sector, la fecha y las señas de tu mascota. Enlaza el aviso original para que te contacten y retíralo cuando vuelva a casa.",
    label: "Ver cómo se gestionan los reencuentros",
    url: "https://guayaquil.gob.ec/direccion-bienestar-animal-fundacion-reunir-mascotas-perdidas/",
  },
];
export default async function Page() {
  const rows = await listings("causa");
  return (
    <div className="wrap pb-10 pt-3">
      <Trail
        steps={[[path, title]]}
        description={description}
        items={guides.map((i) => [i.url, i.title])}
      />
      <Hero
        title={title}
        tag="Comunidad"
        image={image}
        intro="¿Tienes una mañana para ayudar o buscas a una mascota? Conecta con organizaciones locales y comparte lo que necesita tu barrio."
      >
        <a
          href="#registrar"
          className="mt-5 inline-flex rounded-full bg-[#ffdc89] px-5 py-3 font-bold text-[#19352f]"
        >
          Publicar un aviso gratis ↓
        </a>
      </Hero>
      <LocalNav current={path} />
      <h2 className="section-title mb-4">Por dónde empezar</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {guides.map(({ icon: Icon, ...guide }) => (
          <article
            className="paper flex flex-col items-start gap-3 p-6"
            key={guide.title}
          >
            <Icon size={30} className="sea" aria-hidden />
            <h3 className="text-2xl">{guide.title}</h3>
            <p className="mb-2">{guide.body}</p>
            <a
              className="link-more mt-auto"
              href={guide.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              {guide.label}
              <ArrowUpRight size={17} />
            </a>
          </article>
        ))}
      </div>
      <h2 className="section-title mb-3 mt-10">Avisos de la comunidad</h2>
      <p className="max-w-3xl">
        Publicamos avisos revisados y con fecha de cierre. Coordina las
        donaciones en especie directamente con la organización. Guayaquil.app no
        recauda dinero ni atiende emergencias.
      </p>
      <Entries kind="causa" rows={rows} />
      <Propose kind="causa" />
    </div>
  );
}
