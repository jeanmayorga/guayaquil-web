"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { Heart } from "lucide-react";
import { foodPath, type Stop } from "@/lib/local/food";
import { community } from "@/lib/city/social";
import { mapUrl, normalize } from "@/lib/local/barrios";
const MapView = dynamic(() => import("./Map"), {
  ssr: false,
  loading: () => <p className="h-72">Cargando mapa…</p>,
});
type Vote = {
  totals: Record<string, number>;
  choice: string | null;
  signed: boolean;
};
export function Food({ items }: { items: Stop[] }) {
  const [q, search] = useState(""),
    [mode, filter] = useState(""),
    [zone, area] = useState(""),
    [vote, set] = useState<Vote>(),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  async function ballot(choice?: string | null) {
    wait(true);
    say("");
    try {
      const r = await fetch(
        "/api/huecas",
        choice === undefined
          ? { cache: "no-store" }
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ choice }),
            },
      );
      const v = await r.json();
      if (!r.ok) throw Error(v.error);
      set(v);
      if (choice !== undefined)
        say(choice ? "Voto guardado." : "Voto retirado.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void ballot();
  }, []);
  const list = useMemo(() => {
    const rows = items.filter(
      (i) =>
        (!zone || i.zone === zone) &&
        (!mode ||
          mode === "ranking" ||
          (mode === "precio"
            ? (i.cents ?? 500) >= 1 && (i.cents ?? 500) < 500
            : i.dish === mode)) &&
        normalize(
          [i.name, i.dish, i.note, i.zone, i.address].join(" "),
        ).includes(normalize(q)),
    );
    if (mode === "ranking")
      rows.sort(
        (a, b) => (vote?.totals[b.id] || 0) - (vote?.totals[a.id] || 0),
      );
    return rows;
  }, [q, mode, items, vote, zone]);
  return (
    <section>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <label>
          Buscar
          <input
            className="field-input"
            type="search"
            placeholder="Ej. encebollado"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <label>
          Plato o selección
          <select
            className="field-input"
            value={mode}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">Todos los platos</option>
            <option value="precio">Menos de $5</option>
            <option value="ranking">Más votados</option>
            {Array.from(new Set(items.map((r) => r.dish))).map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          Sector
          <select
            className="field-input"
            value={zone}
            onChange={(e) => area(e.target.value)}
          >
            <option value="">Toda la ciudad</option>
            {Array.from(new Set(items.map((r) => r.zone))).map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
      </div>
      {list.some((i) => i.point) && (
        <>
          <MapView rows={list} />
          <p className="my-2 text-xs text-muted-foreground">
            Solo se marcan los lugares con coordenadas de referencia. Comprueba
            la dirección antes de salir.
          </p>
        </>
      )}
      <div className="my-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">
          {list.length} {list.length === 1 ? "parada" : "paradas"}
        </h2>
        {(zone || mode || q) && (
          <button
            className="chip"
            onClick={() => {
              filter("");
              search("");
              area("");
            }}
          >
            Limpiar filtros
          </button>
        )}
      </div>
      <p className="mb-4 text-sm">
        Elige un favorito por cuenta confirmada. Puedes cambiar tu voto. La
        publicidad no influye en el orden de los más votados.{" "}
        {vote && !vote.signed && (
          <Link href="/login?volver=huecas" className="link-more">
            Entra para votar
          </Link>
        )}
      </p>
      {msg && (
        <p
          role="status"
          className="sticky top-2 z-10 mb-3 rounded-xl bg-secondary p-3"
        >
          {msg}
        </p>
      )}
      {!list.length && (
        <p>No hay lugares con esos filtros. Prueba con otro plato o sector.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((r, i) => (
          <article
            key={r.id}
            id={r.id}
            className="paper flex min-w-0 scroll-mt-12 flex-col gap-3 p-5"
          >
            <div className="flex items-center gap-3">
              <span className="display grid size-9 place-items-center rounded-full bg-[#ffdd98] font-bold text-[#3d2011]">
                {i + 1}
              </span>
              <p className="eyebrow">{r.zone}</p>
            </div>
            <h3 className="text-2xl">
              <Link className="hover:underline" href={foodPath(r)}>
                {r.name}
              </Link>
            </h3>
            <b>{r.dish}</b>
            <p className="text-sm">{r.note}</p>
            <p className="text-sm text-muted-foreground">{r.address}</p>
            <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 text-sm">
              <a
                className="link-more"
                target="_blank"
                rel="noopener"
                href={mapUrl(r.address)}
              >
                Cómo llegar ↗
              </a>
              <a className="underline" href={r.source}>
                Fuente
              </a>
              {r.geo && (
                <a className="underline" href={r.geo}>
                  Mapa de referencia
                </a>
              )}
            </div>
            {vote?.signed ? (
              <button
                className={vote.choice === r.id ? "pill" : "chip"}
                aria-pressed={vote.choice === r.id}
                disabled={busy}
                onClick={() => ballot(vote.choice === r.id ? null : r.id)}
              >
                <Heart size={16} />
                {vote.choice === r.id ? "Quitar voto" : "Votar"} ·{" "}
                {vote.totals[r.id] || 0}
              </button>
            ) : (
              vote && (
                <Link className="chip" href="/login?volver=huecas">
                  Votar · {vote.totals[r.id] || 0}
                </Link>
              )
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
export function Suggest() {
  const [message, say] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      className="my-9 grid gap-4 rounded-3xl bg-secondary p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const message = String(new FormData(form).get("message")).trim();
        wait(true);
        try {
          await community({
            action: "report",
            target: "recomendar-hueca",
            details: {
              field: "Otro",
              message: "Recomendación de hueca · " + message,
            },
          });
          say("Gracias. La recomendación quedó en revisión.");
          form.reset();
        } catch (err) {
          say((err as Error).message);
        } finally {
          wait(false);
        }
      }}
    >
      <h2 className="text-2xl">Recomienda una hueca</h2>
      <label>
        Nombre, dirección y plato que vale la pena probar
        <textarea
          required
          className="field-input mt-2 p-3"
          minLength={15}
          maxLength={400}
          name="message"
          placeholder="Incluye una referencia del sector y evita datos personales."
        />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={busy} className="pill">
          Enviar para revisión
        </button>
        <Link className="link-more" href="/negocios#editor">
          Soy dueño de un local →
        </Link>
      </div>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
