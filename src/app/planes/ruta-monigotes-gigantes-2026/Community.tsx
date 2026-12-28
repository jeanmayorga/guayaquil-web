"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { figures } from "@/lib/city/monigotes-vote";
import { monigotesStops, type Stop } from "@/lib/city/monigotes";
import Image from "next/image";
const api = "/api/monigotes";
async function action(operation: string, target: string, file?: File) {
  const res = await fetch(api + (file ? "?stop=" + target : ""), {
    method: "POST",
    headers: file
      ? { "Content-Type": "image/jpeg", "x-photo-consent": "yes" }
      : { "Content-Type": "application/json" },
    body: file || JSON.stringify({ operation, target }),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
function Photo({ src, label }: { src: string; label: string }) {
  return (
    <Image
      width={800}
      height={800}
      unoptimized
      className="max-h-72 w-full rounded-xl object-contain"
      src={"data:image/jpeg;base64," + src}
      alt={label}
    />
  );
}
type Board = { votes: Record<string, number> | null; photos: string[] | null };
export function Community({ stop }: { stop: Stop }) {
  const [board, set] = useState<Board>();
  const [message, say] = useState("");
  const [busy, wait] = useState(false);
  const [version, refresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(api + "?stop=" + stop.id, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(set)
      .catch(() => {
        if (!controller.signal.aborted)
          say("Votación temporalmente no disponible.");
      });
    return () => controller.abort();
  }, [stop.id, version]);
  async function send(target: string, file?: File) {
    wait(true);
    try {
      await action(file ? "photo" : "vote", target, file);
      say(
        file
          ? "Foto recibida para revisión."
          : "Tu voto es para " + target + ".",
      );
      refresh((v) => v + 1);
    } catch (e) {
      say(e instanceof Error ? e.message : "Inténtalo de nuevo.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="border-y py-3 text-sm">
      {board?.photos?.map((src, i) => (
        <Photo
          key={i}
          src={src}
          label={"Foto de la comunidad · " + stop.name}
        />
      ))}
      <details>
        <summary className="cursor-pointer font-bold">
          Votar por mi favorito · Subir foto
        </summary>
        <p className="my-2">
          <Link className="underline" href="/cuenta">
            Inicia sesión
          </Link>{" "}
          para participar. Un voto por cuenta en toda la ruta. Puedes cambiarlo.
        </p>
        {figures[stop.id].map((name) => (
          <button
            key={name}
            disabled={busy || !board}
            className="chip mr-1 mb-2"
            onClick={() => send(name)}
          >
            Votar por {name} · {board?.votes?.[name] ?? 0}
          </button>
        ))}
        {board?.votes && (
          <details>
            <summary className="cursor-pointer">Resultados de la ruta</summary>
            {Object.entries(board.votes)
              .sort((a, b) => b[1] - a[1])
              .map(([name, n]) => (
                <p key={name}>
                  {name} · {n}
                </p>
              ))}
          </details>
        )}
        <form
          className="my-3 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const file = new FormData(e.currentTarget).get("photo");
            if (file instanceof File && file.size) void send(stop.id, file);
          }}
        >
          <label>
            Foto de esta parada · JPG hasta 3,5 MB
            <input
              type="file"
              name="photo"
              accept="image/jpeg"
              className="block w-full"
              required
              onChange={(e) =>
                e.target.setCustomValidity(
                  (e.target.files?.[0]?.size || 0) > 3500000
                    ? "Máximo 3,5 MB"
                    : "",
                )
              }
            />
          </label>
          <label>
            <input required type="checkbox" /> Es mi foto, sin personas
            identificables, y autorizo su publicación en Guayaquil.app tras
            revisión editorial.
          </label>
          <button className="chip" disabled={busy}>
            Enviar foto a revisión
          </button>
        </form>
        {message && <p role="status">{message}</p>}
      </details>
    </div>
  );
}
type Entry = { id: string; stop: string; image: string; created: string };
export function Moderate() {
  const [rows, set] = useState<Entry[]>([]);
  const [note, say] = useState("");
  const [mode, choose] = useState("pending");
  const [busy, wait] = useState(false);
  async function load(view: string, cursor = "", op?: string, id = "") {
    wait(true);
    try {
      if (op) await action(op, id);
      const list = await action(view, cursor);
      set(list);
      choose(view);
      say(list.length ? "" : "Sin fotos en esta página.");
    } catch {
      say("No se pudo procesar la solicitud.");
    } finally {
      wait(false);
    }
  }
  return (
    <details className="paper my-4 p-4">
      <summary>Fotos de monigotes 2026</summary>
      <p>
        Revisa que coincida con la parada y que no haya personas identificables.
      </p>
      <button className="chip" disabled={busy} onClick={() => load("pending")}>
        Pendientes
      </button>
      <button
        className="chip"
        disabled={busy}
        onClick={() => load("published")}
      >
        Publicadas
      </button>
      {rows.map((r) => (
        <div key={r.id}>
          <strong>{monigotesStops.find((s) => s.id === r.stop)?.name}</strong>
          <Photo src={r.image} label={r.stop} />
          {mode === "pending" && (
            <button
              className="chip"
              disabled={busy}
              onClick={() => load(mode, "", "approve", r.id)}
            >
              Publicar
            </button>
          )}
          <button
            className="chip"
            disabled={busy}
            onClick={() => {
              if (confirm("¿Eliminar esta foto?"))
                void load(mode, "", "remove", r.id);
            }}
          >
            Eliminar
          </button>
        </div>
      ))}
      {mode === "published" && rows.length === 8 && (
        <button
          className="chip"
          disabled={busy}
          onClick={() => load(mode, rows[7].created)}
        >
          Siguientes
        </button>
      )}
      <p role="status">{note}</p>
    </details>
  );
}
