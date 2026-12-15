import { cache } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { approvedDining, cityData } from "@/lib/city/data";
import { directory } from "@/lib/city/catalog";
import { boards, postLink, type Topic } from "@/lib/local/board";
import { listings } from "@/lib/local/listings";
import { food, foodPath } from "@/lib/local/food";
import { mapUrl } from "@/lib/local/barrios";
import { publicRoutes } from "@/lib/public-routes";
import { reportUrl } from "@/lib/contact";
import { domain } from "@/lib/urls";
import { localNow } from "../../events/calendar";
import { Card } from "../../descubrir/Explorer";
import { readService, ServicePage } from "../../servicios/PublicPage";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ section: string; slug: string }> };

const resolve = cache(async (section: string, slug: string) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  const path = "/" + section + "/" + slug;
  if (section === "restaurantes" || section === "negocios") {
    const all =
      section === "restaurantes"
        ? directory()
        : approvedDining(await cityData());
    const place = all.find((i) => i.kind && i.href === path);
    if (!place) notFound();
    return {
      path,
      title: place.name,
      description: place.info,
      place,
      back: "/comer",
      label: "Dónde comer",
    };
  }
  if (section === "huecas") {
    const stop = food.find((s) => foodPath(s) === path);
    if (!stop) notFound();
    return {
      path,
      title: stop.name,
      description: stop.note,
      stop,
      back: "/huecas",
      label: "Huecas de Guayaquil",
    };
  }
  const kind = (Object.keys(boards) as Topic[]).find(
    (k) => boards[k].path === section,
  );
  if (kind) {
    const row = (await listings(kind)).find((p) => p.path === path);
    if (!row || (row.expires && row.expires < localNow().slice(0, 10)))
      notFound();
    return {
      path,
      title: row.content.name,
      description: row.content.description,
      row,
      kind,
      back: "/" + section,
      label: boards[kind].label,
    };
  }
  if (["menu", "reservas", "organizadores"].includes(section)) {
    const route = (await publicRoutes()).find(
      (r) => r.kind === "service" && r.path === path,
    );
    if (!route) notFound();
    const service = await readService(route.key);
    const config = service.config;
    return {
      path,
      title: config.kind === "profile" ? config.name : service.title,
      description: config.kind === "profile" ? config.bio : config.intro,
      service,
    };
  }
  notFound();
});

export async function generateMetadata({ params }: Props) {
  const { section, slug } = await params;
  const { path, title, description, service } = await resolve(section, slug);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { url: path, title, description },
    ...(service ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function Detail({ params }: Props) {
  const { section, slug } = await params;
  const { title, back, label, place, stop, row, kind, service, path } =
    await resolve(section, slug);
  const related =
    section === "negocios" || section === "organizadores"
      ? (await publicRoutes()).find((r) => r.path === path)?.related
      : null;
  const links = related?.length ? (
    <nav className="mx-auto max-w-2xl px-4 py-6">
      <h2 className="mb-3 text-xl">Locales y agenda</h2>
      <div className="flex flex-wrap gap-3">
        {related.map((r) => (
          <Link key={r.path} className="chip" href={r.path}>
            {r.title} →
          </Link>
        ))}
      </div>
    </nav>
  ) : null;
  if (service)
    return (
      <>
        <ServicePage data={service} />
        {links}
      </>
    );
  const c = row?.content;
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link className="link-more mb-6" href={back}>
        <ArrowLeft size={17} />
        {label}
      </Link>
      {place ? (
        <>
          <h1 className="sr-only">{title}</h1>
          {place.handle && (
            <p className="sea mb-3 break-all font-bold">
              guayaquil.app{place.handle}
            </p>
          )}
          <Card i={place} dining saves={0} now={localNow()} />
          {links}
        </>
      ) : (
        <article className="paper grid gap-5 break-words p-6 sm:p-9">
          <p className="eyebrow">
            {stop?.dish || c?.category} · {stop?.zone || c?.zone}
          </p>
          <h1 className="page-title">{title}</h1>
          <p>{stop?.note || c?.description}</p>
          {stop && (
            <>
              <p className="text-muted-foreground">{stop.address}</p>
              <div className="flex flex-wrap gap-4">
                <a className="pill" href={mapUrl(stop.address)}>
                  Cómo llegar ↗
                </a>
                <Link className="chip" href={"/huecas#" + stop.id}>
                  Votar en el mapa
                </Link>
                <a className="link-more" href={stop.source}>
                  Fuente ↗
                </a>
              </div>
            </>
          )}
          {row && c && (
            <>
              <ul className="grid gap-2 border-y py-4">
                {c.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
              {row.expires && (
                <p>Hasta el {row.expires.split("-").reverse().join("/")}</p>
              )}
              {kind === "empleo" && (
                <p className="text-sm">
                  Postular es gratis. Si te piden un depósito, reporta el aviso.
                </p>
              )}
              <div className="flex flex-wrap gap-4">
                <a
                  className="pill"
                  href={postLink(row)}
                  rel="noopener noreferrer nofollow"
                >
                  {c.phone
                    ? "WhatsApp"
                    : kind === "marca"
                      ? "Ver catálogo"
                      : "Ver convocatoria"}{" "}
                  ↗
                </a>
                {c.phone && c.url && (
                  <a className="link-more" rel="nofollow" href={c.url}>
                    Sitio web ↗
                  </a>
                )}
                <a className="link-more" href={reportUrl(title, domain + path)}>
                  Reportar
                </a>
              </div>
            </>
          )}
        </article>
      )}
    </div>
  );
}
