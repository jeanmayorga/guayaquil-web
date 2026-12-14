"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { styles, type Entry, type Poster as Draft } from "@/lib/weekly/model";
import { formatDate } from "@/lib/shop/model";
import { eventLink } from "@/lib/shop/services";
import { useShop } from "@/lib/shop/client";
import { Pay } from "../espacios/Pay";
export function Poster({ catalog }: { catalog: Entry[] }) {
  const { account, error } = useShop();
  const [key, select] = useState(catalog[0]?.key || ""),
    [style, color] = useState<Draft["style"]>("vinilo"),
    [format, choose] = useState("post");
  const [sample, show] = useState<{
      src: string;
      quote: string;
      url: string;
    }>(),
    [err, fail] = useState("");
  const entry = catalog.find((e) => e.key === key);
  const url =
    "/api/carteleras/afiche?" + new URLSearchParams({ key, style, format });
  useEffect(() => {
    let saved = "";
    try {
      saved = sessionStorage.getItem("afiche-gye") || "";
      sessionStorage.removeItem("afiche-gye");
    } catch {}
    const copy = new URLSearchParams(location.search || saved);
    if (copy.get("format") === "story") choose("story");
    if (catalog.some((c) => c.key === copy.get("key")))
      select(copy.get("key")!);
    const s = copy.get("style");
    if (s && Object.hasOwn(styles, s)) color(s as Draft["style"]);
  }, [catalog]);
  useEffect(() => {
    if (!entry) return;
    let active = true,
      src = "";
    fail("");
    fetch(url)
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.blob();
        if (!active) return;
        src = URL.createObjectURL(data);
        show({ src, quote: r.headers.get("X-Afiche") || "", url });
      })
      .catch(() => {
        if (active)
          fail("No se pudo crear la muestra. Vuelve a elegir el evento.");
      });
    return () => {
      active = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [url, entry]);
  if (!entry)
    return (
      <p>
        No hay funciones disponibles.{" "}
        <Link className="link-more" href="/publicar">
          Registrar mi evento
        </Link>
      </p>
    );
  const ready = sample?.url === url && sample.quote;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <form
        className="paper grid min-w-0 gap-5 p-5 md:p-7"
        onSubmit={(e) => e.preventDefault()}
      >
        <label className="font-bold">
          Elige una función
          <select
            className="field-input mt-2 font-normal"
            value={key}
            onChange={(e) => select(e.target.value)}
          >
            {catalog.map((e, i) => (
              <option key={i} value={e.key}>
                {e.name} · {formatDate(e.at.slice(0, 16))}
              </option>
            ))}
          </select>
        </label>
        <div>
          <p className="font-bold">{entry.name}</p>
          <p>
            {entry.venue} · {formatDate(entry.at.slice(0, 16))}
          </p>
          <a
            className="link-more"
            target="_blank"
            rel="noopener"
            href={eventLink(entry.slug)}
          >
            Ver enlace del evento ↗
          </a>
        </div>
        <fieldset>
          <legend className="mb-3 font-bold">Paleta</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(styles) as Draft["style"][]).map((s) => (
              <button
                key={s}
                type="button"
                className="chip"
                style={
                  s === style
                    ? { background: styles[s].base, color: styles[s].light }
                    : {}
                }
                aria-pressed={style === s}
                onClick={() => color(s)}
              >
                {styles[s].name}
              </button>
            ))}
          </div>
        </fieldset>
        <p className="rounded-xl bg-secondary p-4 text-sm">
          Recibe las dos imágenes PNG sin marca de muestra y el enlace del
          evento en Mis compras. Puedes descargarlas para publicar en tus redes.
          No incluye difusión.
        </p>
        <Link className="link-more text-sm" href="/publicar">
          ¿Falta tu evento? Regístralo aquí →
        </Link>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <Pay
            key={key + style}
            product="poster"
            remember={() => {
              try {
                sessionStorage.setItem(
                  "afiche-gye",
                  new URLSearchParams({ key, style, format }).toString(),
                );
              } catch {}
              return true;
            }}
            account={account}
            disabled={!ready}
            order={{ action: "poster", key, style, quote: sample?.quote }}
          />
        )}
      </form>
      <div className="flex min-w-0 flex-col items-center gap-4 rounded-3xl bg-secondary p-4 md:p-6">
        <div className="flex flex-wrap justify-center gap-2">
          {["post", "story"].map((f, i) => (
            <button
              key={f}
              className={f === format ? "pill" : "chip"}
              aria-pressed={f === format}
              onClick={() => choose(f)}
            >
              {i ? "Historia" : "Publicación"}
            </button>
          ))}
        </div>
        {err ? (
          <p role="alert">{err}</p>
        ) : ready ? (
          <div
            role="img"
            aria-label={"Muestra de " + entry.name}
            className="w-full max-w-sm rounded-xl bg-contain bg-center bg-no-repeat"
            style={{
              aspectRatio: format === "post" ? "4/5" : "9/16",
              maxHeight: "625px",
              backgroundImage: "url(" + sample.src + ")",
            }}
          />
        ) : (
          <p className="py-16">Dibujando la muestra…</p>
        )}
        <small>
          {format === "story" ? "1080 × 1920" : "1080 × 1350"} px · Ambos
          formatos incluidos
        </small>
      </div>
    </div>
  );
}
