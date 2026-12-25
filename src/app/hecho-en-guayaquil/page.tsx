import { Entries, Propose } from "@/components/Board";
import {
  Hero,
  Trail,
  LocalNav,
  Directions,
  localMeta,
} from "@/components/Local";
import { listings } from "@/lib/local/listings";
import type { Listing } from "@/lib/local/board";
const title = "Hecho en Guayaquil",
  description =
    "Descubre emprendimientos de Guayaquil por categoría y sector. Consulta productos, conoce proyectos locales y registra tu propia marca gratis.";
export const metadata = localMeta(
  "/hecho-en-guayaquil",
  "Hecho en Guayaquil · Directorio de emprendimientos",
  description,
  "/guia/calle-panama.jpg",
);
export const revalidate = 180;
const editorial: Listing[] = [
  {
    id: "guia-graniche",
    content: {
      name: "Chocolates Graniche",
      category: "Alimentos",
      description:
        "Chocolate artesanal que combina el cacao con frutas deshidratadas y nibs. Su historia local comenzó en 2016.",
      items: ["Barras de chocolate", "Cacao en polvo"],
      phone: "",
      until: "",
      zone: "Guayaquil",
      url: "https://pidara.mag.gob.ec/directorio/maria-chequer-barra-de-chocolate-100-sin-gluten-sin-azucar-barra-de-chocolate-70-sin-gluten-con-panela-barra-de-chocolate-56-con-nibs-de-cacao-mango-y-pina-deshidratada-cacao-en-polvo-100-se/",
    },
  },
  {
    id: "guia-snackowen",
    content: {
      name: "Snackowen",
      category: "Mascotas",
      description:
        "De elaborar correas y collares pasó a crear también bocaditos para perros.",
      items: ["Accesorios para paseos", "Helados para perros"],
      phone: "",
      until: "",
      zone: "Guayaquil",
      url: "https://guayaquil.gob.ec/emprendedores-epico-oportunidades-transforman-futuro/",
    },
  },
  {
    id: "guia-pongui",
    content: {
      name: "Pongui Pet",
      category: "Servicios",
      description:
        "Peluquería para mascotas que comenzó en la ciudadela IETEL y amplió su oferta de cuidado animal.",
      items: ["Peluquería para mascotas"],
      phone: "",
      until: "",
      zone: "Guayaquil",
      url: "https://guayaquil.gob.ec/emprendedores-epico-oportunidades-transforman-futuro/",
    },
  },
  {
    id: "guia-nonoy",
    content: {
      name: "La Tía Nonoy",
      category: "Alimentos",
      description:
        "Una iniciativa familiar que lleva una receta costeña a las perchas en presentación empacada.",
      items: ["Bollos empacados"],
      phone: "",
      until: "",
      zone: "Guayaquil",
      url: "https://guayaquil.gob.ec/epico-conecta-talento-guayaquileno-grandes-cadenas-comerciales/",
    },
  },
  {
    id: "guia-moda",
    content: {
      name: "Moda La Fortuna",
      category: "Ropa y accesorios",
      description:
        "Marca familiar que surgió en Guayaquil de la búsqueda de mayor variedad de ropa para jóvenes.",
      items: ["Moda juvenil"],
      phone: "",
      until: "",
      zone: "Guayaquil",
      url: "https://modalafortuna.myshopify.com/pages/nosotros?view=nosotros",
    },
  },
];
export default async function Page() {
  const approved = await listings("marca");
  const rows = [
    ...approved,
    ...editorial.filter(
      (i) =>
        !approved.some(
          (p) => p.content.name.toLowerCase() === i.content.name.toLowerCase(),
        ),
    ),
  ];
  return (
    <div className="wrap pb-10 pt-3">
      <Trail
        steps={[["/hecho-en-guayaquil", title]]}
        items={rows.map((p) => ["/hecho-en-guayaquil#" + p.id, p.content.name])}
        description={description}
      />
      <Hero
        tag="Compra local"
        image="/guia/calle-panama.jpg"
        title={title}
        intro="Conoce a quienes cocinan, diseñan y crean en la ciudad. Explora sus productos y habla directamente con los negocios que comparten su WhatsApp."
      >
        <a
          className="mt-5 inline-flex rounded-full bg-[#ffdc89] px-5 py-3 font-bold text-[#19352f]"
          href="#registrar"
        >
          Registrar mi marca gratis ↓
        </a>
      </Hero>
      <LocalNav current="/hecho-en-guayaquil" />
      <h2 className="section-title">Emprendimientos locales</h2>
      <p className="mt-2 max-w-3xl text-muted-foreground">
        Las referencias editoriales cuentan la historia de cada marca. Consulta
        directamente con el negocio la disponibilidad y los precios antes de
        comprar.
      </p>
      <Entries rows={rows} kind="marca" />
      <aside className="paper p-6">
        <h2 className="text-2xl">Dónde descubrir más marcas</h2>
        <p className="my-3">
          Punto ÉPICO reúne emprendimientos en Panamá y Luzarraga. Consulta las
          marcas participantes antes de hacer una visita por un producto
          específico.
        </p>
        <div className="flex flex-wrap gap-4">
          <Directions to="Punto ÉPICO, Panamá y Luzarraga" />
          <a
            className="link-more"
            href="https://guayaquil.gob.ec/punto-epico-visibiliza-marcas-locales-fortalece-ecosistema-emprendedor/"
          >
            Conocer la iniciativa ↗
          </a>
        </div>
      </aside>
      <Propose kind="marca" />
    </div>
  );
}
