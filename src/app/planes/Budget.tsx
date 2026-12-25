"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { selectPlans } from "@/lib/local/budget";
import { mapUrl } from "@/lib/local/barrios";
import type { Idea } from "@/lib/city/catalog";
import { formatDate } from "@/lib/shop/model";
export function Budget({ ideas, now }: { ideas: Idea[]; now: string }) {
  const [limit, choose] = useState(0),
    [when, setWhen] = useState("all"),
    [topic, setTopic] = useState("");
  const chosen = selectPlans(ideas, now, limit, when, topic);
  const dated = chosen.filter((i) => i.start);
  return (
    <section id="planes" className="my-8">
      <h2 className="section-title">¿Cuánto quieres gastar en la entrada?</h2>
      <div className="mt-4 grid items-center gap-4 lg:grid-cols-[2fr_1fr_1fr]">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Por persona</legend>
          <div className="flex flex-wrap gap-1.5">
            {[0, 5, 10, 20].map((n) => (
              <button
                key={n}
                className={n === limit ? "pill" : "chip"}
                aria-pressed={limit === n}
                onClick={() => choose(n)}
              >
                {!n ? "Gratis" : "Hasta $" + n}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="text-sm font-semibold">
          Fecha
          <select
            className="field-input"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          >
            <option value="all">Paseos y agenda</option>
            <option value="today">Eventos de hoy</option>
            <option value="weekend">Eventos del fin de semana</option>
          </select>
        </label>
        <label className="text-sm font-semibold">
          Qué hacer
          <select
            className="field-input"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            {[
              ["", "Todo"],
              ["familias", "En familia"],
              ["parques", "Parques"],
              ["museos", "Museos y exposiciones"],
              ["musica", "Música"],
              ["ferias", "Ferias"],
              ["talleres", "Talleres"],
              ["deportes", "Deporte"],
            ].map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="my-5 max-w-3xl text-sm text-muted-foreground">
        Mostramos el valor de entrada más bajo publicado. Verifica cupos y
        horarios antes de salir. El transporte, los consumos y las atracciones
        dentro del lugar pueden tener costo.
      </p>
      <p role="status" className="mb-4 font-semibold">
        {chosen.length
          ? chosen.length + " opciones · " + dated.length + " con fecha"
          : "Sin opciones para estos filtros."}
      </p>
      {!chosen.length && (
        <button
          className="chip"
          onClick={() => {
            choose(0);
            setWhen("all");
            setTopic("");
          }}
        >
          Volver a todos los planes gratis
        </button>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {chosen.map((i) => (
          <article
            key={i.id}
            className="paper flex min-w-0 flex-col gap-3 break-words p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow">
                {i.start ? formatDate(i.start.slice(0, 16)) : i.zone}
              </span>
              <span className="rounded-full bg-[#daf7e8] px-3 py-1 text-sm font-bold text-[#094236]">
                {i.price === 0
                  ? "Acceso libre"
                  : "Desde $" + i.price?.toFixed(2)}
              </span>
            </div>
            <h3 className="text-xl">
              <a href={i.href} className="hover:underline">
                {i.name} <ArrowUpRight size={16} className="inline" />
              </a>
            </h3>
            <p className="text-sm text-muted-foreground">{i.info}</p>
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
              {i.address && (
                <a
                  className="link-more text-sm"
                  target="_blank"
                  rel="noopener"
                  href={mapUrl(i.address)}
                >
                  <MapPin size={15} />
                  Cómo llegar
                </a>
              )}
              <Link
                prefetch={false}
                className="chip text-sm"
                href={"/armar-plan?idea=" + encodeURIComponent(i.id)}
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
