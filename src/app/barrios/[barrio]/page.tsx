import Link from "next/link";
import { notFound } from "next/navigation";
import { barrios, belongs, type Barrio } from "@/lib/local/barrios";
import { cityGuide } from "@/lib/local/data";
import {
  Hero,
  localMeta,
  LocalNav,
  LocalList,
  Trail,
  Contribute,
  Directions,
} from "@/components/Local";
export const revalidate = 300;
export const dynamicParams = false;
type Props = { params: Promise<{ barrio: string }> };
export const generateStaticParams = () =>
  barrios.map((b) => ({ barrio: b.slug }));
function find(slug: string) {
  return barrios.find((b) => b.slug === slug) ?? notFound();
}
function info(b: Barrio) {
  return {
    path: "/barrios/" + b.slug,
    title:
      b.slug === "centro"
        ? "Qué hacer en el Centro de Guayaquil"
        : b.name + ", Guayaquil · " + b.tag,
    description:
      "Visita " +
      b.name +
      " en Guayaquil. " +
      b.anchor +
      ", historia del sector y recomendaciones para organizar tu salida.",
  };
}
export async function generateMetadata({ params }: Props) {
  const b = find((await params).barrio),
    m = info(b);
  return localMeta(m.path, m.title, m.description, b.photo);
}
export default async function Page({ params }: Props) {
  const b = find((await params).barrio),
    m = info(b);
  const { spots, events } = await cityGuide();
  const here = spots.filter((i) => belongs(b, i));
  const list = events.filter((i) => belongs(b, i)).slice(0, 12);
  return (
    <div className="wrap pb-10 pt-3">
      <Trail
        steps={[
          ["/barrios", "Barrios de Guayaquil"],
          [m.path, b.name],
        ]}
        description={m.description}
        items={list.map((i) => [i.href, i.name])}
      />
      <Hero
        title={b.name}
        intro={b.story}
        tag={b.zone + " · Guayaquil"}
        image={b.photo}
      />
      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <p className="eyebrow mb-2">{b.tag}</p>
          <h2 className="section-title">{b.plan}</h2>
          <p className="mt-3 text-lg leading-relaxed">{b.walk}</p>
          <p className="my-4 leading-relaxed text-muted-foreground">{b.tip}</p>
          <a className="link-more text-sm" href={b.source}>
            Leer más sobre {b.name} ↗
          </a>
        </div>
        <div className="rounded-3xl bg-secondary p-6">
          <h2 className="text-xl">Punto de referencia</h2>
          <p className="my-3">{b.anchor}</p>
          <Directions to={b.anchor} />
          <div className="mt-5 border-t pt-4">
            <Link className="link-more" href="/hoy?ver=cerca">
              Ver planes cerca de mi ubicación →
            </Link>
          </div>
        </div>
      </div>
      <LocalList title="Próximas funciones y encuentros" items={list} />
      <LocalList
        title="Lugares para visitar"
        items={here.filter((i) => !i.kind)}
      />
      <LocalList title="Dónde comer" items={here.filter((i) => i.kind)} />
      <Contribute />
      <h2 className="mb-4 text-xl">Más barrios de Guayaquil</h2>
      <div className="flex flex-wrap gap-2">
        {barrios
          .filter((x) => x !== b)
          .map((x) => (
            <Link href={"/barrios/" + x.slug} key={x.slug} className="chip">
              {x.name}
            </Link>
          ))}
      </div>
      <LocalNav current={m.path} />
    </div>
  );
}
