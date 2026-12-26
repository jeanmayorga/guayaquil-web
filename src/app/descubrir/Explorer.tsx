"use client";
import { NewYearLink } from "@/components/NewYearLink";
import { newYearQuery, newYearSeason } from "@/lib/city/new-year";
import { MonigotesBanner } from "@/components/MonigotesBanner";
import { showMonigotes, routeResult } from "@/lib/city/monigotes";
import { activeDeal } from "@/lib/city/dining";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Shuffle,
  Plus,
  MapPin,
  Search,
  Utensils,
  Coffee,
  Wine,
  Soup,
  Fish,
  Film,
  Compass,
  Camera,
  Music,
  TreePalm,
  Landmark,
} from "lucide-react";
import {
  type Idea,
  matchesIdea,
  topics,
  label,
  maps,
  isOpen,
} from "@/lib/city/catalog";
import { cinemaName } from "@/lib/city/cinema-links";
import type { Ad } from "@/lib/city/input";
import { SavePlan, useSaved } from "../events/components/SavePlan";
import { useAgendaClock } from "../events/components/useAgendaClock";
import { sessionLabel } from "../events/sessions";
import { slugify } from "@/lib/utils";
import { itemKey, followKeys } from "@/lib/city/social";
import { moods } from "./CityNav";
type Props = {
  order?: string;
  ideas: Idea[];
  top: Record<string, number>;
  ads: Ad[];
  now: string;
  initial: string;
  query: string;
  dining?: boolean;
};
const uniq = (a: string[]) => [...new Set(a.filter(Boolean))].sort();
const colors = ["#ffdfae", "#bce5dd", "#f7ccbd", "#ccdeef"];
const names = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export function Card({
  i,
  cinemas,
  now,
  saves,
  rank,
  dining,
}: {
  i: Idea;
  cinemas?: Set<string>;
  now: string;
  saves: number;
  rank?: number;
  dining?: boolean;
}) {
  const Icon =
    i.kind === "Cafetería"
      ? Coffee
      : i.kind === "Bar"
        ? Wine
        : i.kind === "Hueca"
          ? Soup
          : i.cuisine === "Nikkei"
            ? Fish
            : i.kind
              ? Utensils
              : i.tags.includes("cine")
                ? Film
                : i.tags.includes("museos")
                  ? Landmark
                  : i.tags.includes("playas")
                    ? TreePalm
                    : i.tags.includes("musica")
                      ? Music
                      : i.tags.includes("fotos")
                        ? Camera
                        : Compass;
  const href = dining ? i.menu! : i.href;
  const [failed, setFailed] = useState("");
  const src = failed === i.photo ? undefined : i.photo;
  const open = i.hours?.some(Boolean) ? isOpen(i.hours, now) : null;
  return (
    <article
      id={i.id}
      className="paper relative flex min-w-0 scroll-mt-5 flex-col overflow-hidden"
    >
      <div
        className="relative h-36 overflow-hidden"
        style={{ backgroundColor: colors[i.name.length % 4] }}
      >
        {src ? (
          src.startsWith("/") ? (
            <Image
              fill
              alt=""
              className="object-cover"
              src={src}
              onError={() => setFailed(src)}
              sizes="(max-width:640px) 90vw, 380px"
            />
          ) : (
            <Image
              fill
              unoptimized
              onError={() => setFailed(src)}
              alt=""
              className={
                cinemas ? "bg-[#0b3441] object-contain" : "object-cover"
              }
              referrerPolicy="no-referrer"
              src={src}
            />
          )
        ) : (
          <>
            <Icon
              size={172}
              strokeWidth={1.2}
              className="absolute -bottom-8 right-3 -rotate-12 text-[#0e3740]/20"
            />
            <Icon
              size={45}
              className="absolute bottom-5 left-5 text-[#0e3740]"
            />
          </>
        )}
        {cinemas && (
          <Link
            prefetch={false}
            href={href}
            className="absolute inset-0"
            aria-label={"Abrir ficha de " + i.name}
          />
        )}
        <SavePlan compact slug={itemKey(i)} name={i.name} />
        <div className="absolute left-3 top-3 rounded-xl bg-[#102f39] px-3 py-1.5 text-sm font-bold text-white">
          {cinemas
            ? cinemas.size + (cinemas.size === 1 ? " cine" : " cines")
            : i.start
              ? sessionLabel(i.start)
              : i.kind || i.zone}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {i.highlight && <p className="eyebrow">Publicidad · {i.highlight}</p>}
        {!!saves && (
          <p className="sea text-xs font-bold">
            {rank ? "#" + rank + " · " : ""}
            {saves} guardados esta semana
          </p>
        )}
        <h2 className="break-words text-2xl">
          <Link prefetch={false} href={i.href} className="hover:underline">
            {i.name}
          </Link>
        </h2>
        <p className="text-sm text-muted-foreground">
          {cinemas ? [...cinemas].map(cinemaName).join(" · ") : i.info}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
          <span>
            {cinemas && i.start
              ? "Próxima función · " +
                i.start.slice(11, 16) +
                " · " +
                cinemaName(i.zone)
              : label(i)}
          </span>
          {i.kind && <span>· {i.zone}</span>}
          {open !== null && (
            <span className={open ? "sea" : ""}>
              · {open ? "Abierto ahora" : "Cerrado ahora"}
            </span>
          )}
        </div>
        {activeDeal(i, now) && (
          <p className="rounded-lg bg-accent p-2 text-sm font-bold">
            {i.promo} · Hasta {i.until}{" "}
            {i.promoSource && (
              <a
                className="underline"
                data-action="promo_open"
                href={i.promoSource}
              >
                Condiciones
              </a>
            )}
          </p>
        )}
        {dining && (
          <>
            <a className="sea text-sm hover:underline" href={maps(i)}>
              <MapPin className="mr-1 inline" size={15} />
              {i.address}
            </a>
            {open !== null ? (
              <details className="text-sm">
                <summary>Ver horarios</summary>
                {i.hours?.map((h, n) => (
                  <div key={n}>
                    {names[n]} · {h || "Cerrado"}
                  </div>
                ))}
              </details>
            ) : (
              <p className="text-sm">Consulta el horario con el local.</p>
            )}
            <div className="flex flex-wrap gap-3 text-sm font-bold">
              {i.booking && (
                <a href={i.booking} className="link-more">
                  Reservar mesa →
                </a>
              )}
              {i.phone && (
                <a
                  className="sea hover:underline"
                  href={
                    "https://wa.me/" +
                    i.phone +
                    "?text=" +
                    encodeURIComponent(
                      "Hola, quisiera consultar una reserva en " + i.name + ".",
                    )
                  }
                >
                  {i.booking ? "WhatsApp" : "Reservar por WhatsApp"}
                </a>
              )}
              {i.source && i.source !== i.menu && (
                <a className="underline" href={i.source}>
                  Fuente
                </a>
              )}
            </div>
          </>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-4 pt-3">
          <Link prefetch={false} className="link-more text-sm" href={href}>
            {dining
              ? "Carta y detalles"
              : i.kind
                ? "Ver local"
                : i.start
                  ? cinemas
                    ? "Ver cines y horarios"
                    : "Ver función"
                  : i.href.startsWith("/")
                    ? "Ver guía"
                    : "Fuente oficial"}{" "}
            ↗
          </Link>
          {!cinemas && (
            <Link
              prefetch={false}
              className="chip ml-auto"
              href={"/armar-plan?idea=" + i.id}
            >
              <Plus size={15} /> Mi ruta
            </Link>
          )}
        </div>
        {dining && (
          <a className="link-more text-sm" href={maps(i)}>
            Ver fotos y ubicación en Maps ↗
          </a>
        )}
        {dining && (
          <SavePlan slug={"seguir-" + slugify(i.name)} name={i.name} team />
        )}
      </div>
    </article>
  );
}
export function Explorer({
  order,
  ideas,
  top,
  ads,
  now: initialNow,
  initial,
  query,
  dining,
}: Props) {
  const now = useAgendaClock(initialNow);
  const [expanded, setExpanded] = useState(false);
  const [q, setQ] = useState(query),
    [theme, setTheme] = useState(Object.hasOwn(topics, initial) ? initial : ""),
    [kind, setKind] = useState(""),
    [cuisine, setCuisine] = useState(""),
    [area, setArea] = useState(""),
    [open, setOpen] = useState(false),
    [deals, setDeals] = useState(false),
    [limit, setLimit] = useState(12),
    [sort, setSort] = useState(order || ""),
    [seed, setSeed] = useState(
      initial === "azar"
        ? Number(initialNow.replace(/\D/g, "").slice(-6)) + 1
        : 0,
    );
  const saved = useSaved();
  const interests = new Set(
    ideas.filter((i) => saved.includes(itemKey(i))).flatMap((i) => i.tags),
  );
  function affinity(i: Idea) {
    return (
      (followKeys(i).some((f) => saved.includes(f)) ? 50 : 0) +
      i.tags.filter((t) => interests.has(t)).length
    );
  }
  const route =
    !dining && !theme && !area && !kind && !seed && !sort && showMonigotes(now)
      ? routeResult(q)
      : undefined;
  const filtered = ideas.filter(
    (i) =>
      matchesIdea(i, theme, q, now) &&
      (!cuisine || i.cuisine === cuisine) &&
      (!area || i.zone === area) &&
      (!kind || kind === i.kind) &&
      (!open || isOpen(i.hours, now)) &&
      (!deals || activeDeal(i, now)) &&
      (sort !== "popular" || top[itemKey(i)]),
  );
  const locations = new Map<string, Set<string>>();
  for (const film of ideas) {
    if (!film.tags.includes("cine") || !film.start || film.start < now)
      continue;
    if (!locations.has(film.name)) locations.set(film.name, new Set());
    locations.get(film.name)!.add(film.zone);
  }
  const seen = new Set<string>();
  const rows = filtered
    .filter((i) => {
      const key = i.tags.includes("cine")
        ? i.name
        : sort === "popular"
          ? itemKey(i)
          : i.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) =>
      sort === "precio"
        ? (a.price ?? Infinity) - (b.price ?? Infinity)
        : sort === "personal"
          ? affinity(b) - affinity(a)
          : sort === "popular"
            ? (top[itemKey(b)] || 0) - (top[itemKey(a)] || 0)
            : Number(!!b.highlight) - Number(!!a.highlight) ||
              (dining ? (top[itemKey(b)] || 0) - (top[itemKey(a)] || 0) : 0),
    );
  function update(next: string, text = q) {
    setTheme(next);
    setQ(text);
    setSeed(0);
    setLimit(12);
    if (!dining)
      history.replaceState(
        null,
        "",
        "/descubrir?" + new URLSearchParams({ tema: next, q: text }),
      );
  }
  function reset() {
    update("", "");
    setKind("");
    setArea("");
    setCuisine("");
    setOpen(false);
    setDeals(false);
    setSort("");
  }
  const yearGuide =
    !dining &&
    !area &&
    !theme &&
    !kind &&
    !seed &&
    !sort &&
    newYearSeason(now) &&
    newYearQuery(q);
  const count = rows.length + Number(Boolean(route)) + Number(yearGuide);
  const sponsors = ads.filter(
    (a) => a.product === "sponsor" && a.target === (dining ? "comer" : theme),
  );
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">
            {dining ? "Sabores de la ciudad" : "Guayaquil y alrededores"}
          </p>
          <h1 className="page-title max-sm:!text-3xl">
            {dining
              ? "Dónde comer"
              : theme
                ? topics[theme as keyof typeof topics]
                : "Descubre tu próximo plan"}
          </h1>
        </div>
        {!dining && (
          <button
            className="pill max-sm:!text-xs max-sm:!px-3"
            onClick={() =>
              setSeed((n) => n + 1 + Math.floor(Math.random() * 9999))
            }
          >
            <Shuffle size={18} />
            Sorpréndeme
          </button>
        )}
      </div>
      {!dining && (
        <div className="mb-4 flex gap-2 overflow-auto pb-1 sm:flex-wrap [&>button]:shrink-0">
          {moods.slice(0, -1).map(([key, name, Icon]) => (
            <button
              key={key}
              className="chip"
              aria-pressed={key === theme}
              onClick={() => update(key === theme ? "" : key)}
            >
              <Icon size={16} />
              {name}
            </button>
          ))}
        </div>
      )}
      <div
        className={
          "grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr] max-sm:[&>select]:col-span-2 " +
          (!expanded ? "max-sm:[&>select]:hidden" : "")
        }
      >
        <label className="relative min-w-0">
          <Search size={18} className="absolute left-3 top-4" />
          <input
            aria-label="Buscar en la ciudad"
            className="field-input pl-10"
            type="search"
            placeholder={
              dining ? "Nombre o plato" : "Artista, película, lugar o evento"
            }
            value={q}
            maxLength={120}
            onChange={(e) => update(theme, e.target.value)}
          />
        </label>
        <button
          type="button"
          className="chip sm:hidden"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          Filtros
        </button>
        {dining ? (
          <select
            className="field-input"
            aria-label="Tipo"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="">Todos los tipos</option>
            {uniq(ideas.map((i) => i.kind || "")).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        ) : (
          <select
            className="field-input"
            aria-label="Tema"
            value={theme}
            onChange={(e) => update(e.target.value)}
          >
            <option value="">Todos los temas</option>
            {Object.entries(topics).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Sector"
          className="field-input"
          value={area}
          onChange={(e) => setArea(e.target.value)}
        >
          <option value="">Todos los sectores</option>
          {uniq(ideas.map((i) => i.zone)).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <select
          aria-label="Orden"
          className="field-input"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="">Sugeridos</option>
          <option value="personal">Para mí</option>
          <option value="popular">Más guardados</option>
          <option value="precio">Menor precio</option>
        </select>
      </div>
      {dining && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            className="field-input sm:!w-auto"
            aria-label="Cocina"
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
          >
            <option value="">Todas las cocinas</option>
            {uniq(ideas.map((i) => i.cuisine || "")).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <button
            className="chip"
            aria-pressed={open}
            onClick={() => setOpen(!open)}
          >
            Abiertos ahora
          </button>
          <button
            className="chip"
            aria-pressed={deals}
            onClick={() => setDeals(!deals)}
          >
            Promos y happy hours
          </button>
        </div>
      )}
      <p className="my-3 max-w-3xl text-xs text-muted-foreground sm:text-sm">
        {dining
          ? "Consumo estimado por persona. Confirma horarios en feriados. Ordenamos por guardados de los últimos siete días y luego por selección editorial."
          : "Los precios son por persona. Confirma disponibilidad, edades y cargos con la fuente."}{" "}
        {sort === "personal" &&
          "Priorizamos lo que sigues y las categorías de tus favoritos en este dispositivo."}
      </p>
      {sponsors.map((sponsor, i) => (
        <p className="paper mb-4 break-words p-4" key={i}>
          Publicidad · {sponsor.title}
        </p>
      ))}
      <div className="mb-4 flex items-center gap-4">
        <b role="status">
          {seed && rows.length
            ? "Una idea al azar"
            : count === 1
              ? "1 resultado"
              : count + " resultados"}
        </b>
        <button className="link-more text-sm" onClick={reset}>
          Ver todo
        </button>
      </div>
      {route && <MonigotesBanner result={route} />}
      {yearGuide && <NewYearLink now={now} />}
      {!count && (
        <div className="paper p-8">
          {sort === "popular"
            ? "Todavía no hay suficientes guardados esta semana."
            : "No encontramos opciones con estos filtros."}
        </div>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {(seed && rows.length
          ? [rows[seed % rows.length]]
          : rows.slice(0, dining ? rows.length : limit)
        ).map((i, n) => (
          <Card
            key={i.id}
            i={i}
            cinemas={
              i.tags.includes("cine") ? locations.get(i.name) : undefined
            }
            dining={dining}
            now={now}
            saves={top[itemKey(i)]}
            rank={(dining && !sort) || sort === "popular" ? n + 1 : undefined}
          />
        ))}
      </div>
      {!dining && !seed && limit < rows.length && (
        <button className="chip mt-6" onClick={() => setLimit(limit + 12)}>
          Ver más resultados
        </button>
      )}
    </>
  );
}
