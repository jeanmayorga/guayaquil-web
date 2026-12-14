import Link from "next/link";
import { upcomingCards } from "../events/listing";
import { localNow } from "../events/calendar";
import { directory, eventIdeas } from "@/lib/city/catalog";
import { affordable } from "@/lib/local/budget";
import { Hero, LocalNav, Trail, localMeta } from "@/components/Local";
import { Budget } from "./Budget";
import { pages } from "./pages";
const path = "/planes/gratis",
  image = "/guia/iguanas.jpg",
  { title, intro } = pages.gratis;
export const freeMeta = localMeta(
  path,
  title + " y salidas de hasta $20",
  intro,
  image,
);
export async function FreePage() {
  const now = localNow();
  const events = eventIdeas(await upcomingCards(now), now).sort((a, b) =>
    (a.start || "").localeCompare(b.start || ""),
  );
  const ideas = [...events, ...directory()].filter((i) => affordable(i, 20));
  return (
    <div className="wrap pb-10 pt-3">
      <Trail
        steps={[[path, title]]}
        description={intro}
        items={ideas.filter((i) => i.price === 0).map((i) => [i.href, i.name])}
      />
      <Hero
        title={title}
        intro="Pasea entre las iguanas del centro, descubre la historia del cacao o arma una ruta junto al río. Encuentra opciones de entrada libre y filtra los eventos según tu bolsillo."
        tag="Guayaquil gratis"
        image={image}
      />
      <LocalNav current={path} />
      <Budget ideas={ideas} now={now} />
      <aside className="paper my-8 p-6">
        <h2 className="text-2xl">Una tarde a pie por el centro</h2>
        <p className="mb-5 mt-2 max-w-3xl">
          Empieza en el Parque Seminario, frente a la Catedral. Camina por 10 de
          Agosto hacia el Malecón 2000 y recorre la orilla del Guayas en
          dirección a La Rotonda. Puedes terminar en la calle Panamá para ver
          sus esculturas.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/barrios/centro" className="pill">
            Conocer el centro
          </Link>
          <Link href="/planes/hoy" className="chip">
            Agenda de hoy
          </Link>
          <Link href="/planes/fin-de-semana" className="chip">
            Fin de semana
          </Link>
          <Link href="/publicar" className="chip">
            Publicar un evento
          </Link>
        </div>
      </aside>
    </div>
  );
}
