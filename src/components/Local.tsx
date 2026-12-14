import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  MapPin,
  ChevronRight,
  MapPinned,
  Milestone,
} from "lucide-react";
import { PhotoCredits } from "@/app/sobre-guayaquil/PhotoCredits";
import type { Idea } from "@/lib/city/catalog";
import { formatDate } from "@/lib/shop/model";
import { mapUrl } from "@/lib/local/barrios";
const base = "https://www.guayaquil.app";
import {
  sections,
  placements,
  sponsorLink,
  sponsors,
} from "@/lib/local/sponsors";
import { cityData } from "@/lib/city/data";
async function Support({ path }: { path: string }) {
  const selected = placements.find((p) => p.path === path);
  if (!selected) return null;
  const ads = sponsors((await cityData()).ads, selected.id);
  return (
    <aside
      aria-label="Patrocinadores"
      className="mb-6 flex flex-wrap items-center gap-3 text-sm"
    >
      {ads.map((name, i) => (
        <p key={i} className="paper min-w-0 break-words px-4 py-2">
          <span className="font-bold">Publicidad</span> · {name}
        </p>
      ))}
      <Link
        prefetch={false}
        rel="nofollow"
        href={sponsorLink(selected.id)}
        className="ml-auto font-semibold text-muted-foreground underline underline-offset-4"
      >
        {path.startsWith("/barrios/")
          ? "Anunciar mi negocio en este barrio"
          : path === "/pasaporte"
            ? "Comprar publicidad en el pasaporte o una ruta"
            : "Anunciar mi negocio en esta sección"}
      </Link>
    </aside>
  );
}
export function LocalNav({ current = "" }: { current?: string }) {
  return (
    <>
      <nav
        aria-label="Comunidad de Guayaquil"
        className="my-6 flex flex-wrap items-center gap-2"
      >
        <span className="eyebrow mr-2">
          <MapPinned size={17} /> La ciudad
        </span>
        {sections.map(([path, label]) => (
          <Link
            prefetch={false}
            key={path}
            className={current === path ? "pill" : "chip"}
            aria-current={current === path ? "page" : undefined}
            href={path}
          >
            {label}
          </Link>
        ))}
      </nav>
      {current && <Support path={current} />}
    </>
  );
}
export function localMeta(
  path: string,
  title: string,
  description: string,
  image = "/portada.jpg",
): Metadata {
  return {
    title: { absolute: title + " | Guayaquil.app" },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: "Guayaquil.app",
      locale: "es_EC",
      title,
      description,
      url: path,
      images: [image || "/portada.jpg"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image || "/portada.jpg"],
    },
  };
}
type Row = [string, string];
export function Trail({
  steps,
  items = [],
  description,
}: {
  steps: Row[];
  items?: Row[];
  description: string;
}) {
  const chain: Row[] = [["/", "Inicio"], ...steps],
    [path, name] = steps[steps.length - 1];
  const list = (v: Row[]) =>
    v.map(([href, label], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: label,
      item: new URL(href, base).href,
    }));
  const json = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": base + path + "#migas",
        itemListElement: list(chain),
      },
      {
        "@type": "CollectionPage",
        url: base + path,
        name,
        description,
        inLanguage: "es-EC",
        breadcrumb: { "@id": base + path + "#migas" },
        about: { "@type": "City", name: "Guayaquil" },
        ...(items.length
          ? {
              mainEntity: { "@type": "ItemList", itemListElement: list(items) },
            }
          : {}),
      },
    ],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(json).replace(/</g, "\\u003c"),
        }}
      />
      <nav
        aria-label="Ruta de navegación"
        className="my-4 flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
      >
        {chain.map(([url, title], i) =>
          i === chain.length - 1 ? (
            <span key={url} aria-current="page">
              {title}
            </span>
          ) : (
            <span key={url} className="inline-flex items-center gap-1">
              <Link className="hover:underline" href={url}>
                {title}
              </Link>
              <ChevronRight size={15} />
            </span>
          ),
        )}
      </nav>
    </>
  );
}
export function Hero({
  title,
  intro,
  tag,
  image,
  children,
}: {
  title: string;
  intro: string;
  tag: string;
  image?: string;
  children?: React.ReactNode;
}) {
  return (
    <>
      <header className="relative isolate grid overflow-hidden rounded-[28px] bg-[#093735] text-[#fffceb] md:grid-cols-[1.3fr_1fr]">
        <div className="p-6 md:p-9 lg:p-12">
          <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-[#beeede]">
            <Milestone size={19} />
            {tag}
          </p>
          <h1 className="text-[clamp(2.3rem,5.5vw,4.6rem)] font-extrabold leading-[.98] tracking-[-.05em]">
            {title}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
            {intro}
          </p>
          {children}
        </div>
        {image ? (
          <div className="relative min-h-48">
            <Image
              src={image}
              fill
              alt=""
              priority
              className="object-cover"
              sizes="(min-width: 768px) 44vw, 100vw"
            />
          </div>
        ) : (
          <svg
            viewBox="0 0 490 300"
            aria-hidden="true"
            className="h-auto w-full max-w-[530px] self-end justify-self-end"
            fill="none"
          >
            <circle cx="310" cy="140" r="125" fill="#ffca6f" />
            <path
              d="M111 69q16-16 32 0 12-22 37-14M80 102q9-11 21-2 7-14 21-7"
              stroke="#fffceb"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M0 223Q70 161 148 199T304 173Q393 89 490 154V289H0"
              fill="#4dafa1"
            />
            {Array.from({ length: 10 }, (_, i) => (
              <g
                key={i}
                transform={
                  "translate(" +
                  i * 53 +
                  " " +
                  (214 - Math.sin(i * 0.94) * 19 - i * 5) +
                  ")"
                }
              >
                <path
                  d="M0 8L28 -18 56 8V90H0Z"
                  fill={["#f87652", "#fff1cd", "#efac41", "#c5e6cb"][i % 4]}
                />
                <path
                  d="M9 18h10v16H9zm25 0h10v16H34zM20 48h16v32H20z"
                  fill="#144648"
                />
              </g>
            ))}
            <path d="M376 186l10-97h26l10 97" fill="#fffceb" />
            <path
              d="M383 116h32l3 30h-39zM379 89h41v-6h-41zM378 62h42l-21-15z"
              fill="#f55d46"
            />
            <path d="M388 82V64h22v18" stroke="#12322e" strokeWidth="5" />
            <path d="M0 260Q70 225 189 264T490 240V300H0Z" fill="#60cec6" />
            <path
              d="M50 269h70m32 9h33m181 9h64"
              stroke="#fffceb"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        )}
      </header>
      {image && <PhotoCredits image={image} />}
    </>
  );
}
export function Directions({ to }: { to: string }) {
  return (
    <a
      className="link-more text-sm"
      target="_blank"
      rel="noopener"
      href={mapUrl(to)}
    >
      <MapPin size={15} />
      Cómo llegar
    </a>
  );
}
export function LocalList({ items, title }: { items: Idea[]; title: string }) {
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <h2 className="section-title mb-4">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <article className="paper flex min-w-0 flex-col gap-3 p-5" key={i.id}>
            <p className="eyebrow">
              {i.start ? formatDate(i.start.slice(0, 16)) : i.zone}
            </p>
            <h3 className="text-xl">
              <Link
                href={i.kind ? "/comer#" + i.id : i.href}
                prefetch={false}
                className="hover:underline"
              >
                {i.name} <ArrowUpRight className="inline" size={16} />
              </Link>
            </h3>
            <p className="text-sm text-muted-foreground">{i.info}</p>
            {i.promo && (
              <p className="text-sm font-semibold">
                {i.promo}
                {i.until ? " · Hasta " + i.until : ""}
              </p>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-3">
              {i.address && <Directions to={i.address} />}
              <Link
                href={"/armar-plan?idea=" + encodeURIComponent(i.id)}
                prefetch={false}
                className="chip text-sm"
              >
                + Mi ruta
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
export function Contribute() {
  return (
    <section className="my-9 flex flex-wrap items-center gap-4 rounded-3xl bg-secondary p-6">
      <h2 className="mr-auto text-2xl">¿Qué falta en tu barrio?</h2>
      <Link className="pill" href="/publicar">
        Publicar evento
      </Link>
      <Link className="chip" href="/negocios#editor">
        Registrar local
      </Link>
      <Link className="link-more" href="/contacto">
        Sugerir un cambio
      </Link>
    </section>
  );
}
