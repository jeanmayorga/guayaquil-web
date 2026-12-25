"use client";
import { useState, useCallback, useEffect } from "react";
import { QrCode, UsersRound } from "lucide-react";
import { request } from "@/lib/shop/client";
import type { Order, Answer } from "@/lib/shop/model";
import { Scan } from "./Scan";
export function Attendance({
  order,
  refresh,
}: {
  order: Order;
  refresh: () => Promise<void>;
}) {
  const [guests, set] = useState<Answer[]>(),
    [message, say] = useState(""),
    [code, write] = useState(""),
    [camera, scan] = useState(false),
    [busy, wait] = useState(false);
  const { id, active, share, product } = order;
  const path = "/i#" + share;
  const [link, setLink] = useState("");
  useEffect(() => {
    setLink(location.origin + path);
  }, [path]);
  const receive = useCallback((s: string) => {
    scan(false);
    write(s);
    say("Pase leído. Confirma el ingreso.");
  }, []);
  async function run(fn: () => Promise<void>) {
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function list() {
    const data = await request<{ guests: Answer[] }>({ action: "guests", id });
    set(data.guests);
  }
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        {active && (
          <>
            <a target="_blank" rel="noreferrer" className="pill" href={path}>
              Ver invitación
            </a>
            <a
              className="link-more"
              target="_blank"
              rel="noreferrer"
              href={
                "https://wa.me/?text=" +
                encodeURIComponent("¡Te invito! " + link)
              }
            >
              WhatsApp
            </a>
            <button
              className="chip"
              onClick={() =>
                void run(async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    say("Enlace copiado.");
                  } catch {
                    say(link);
                  }
                })
              }
            >
              Copiar enlace
            </button>
          </>
        )}
        <button className="chip" disabled={busy} onClick={() => void run(list)}>
          <UsersRound size={16} />
          {guests ? "Actualizar lista" : "Ver invitados"}
        </button>
        <button
          className="link-more"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await request({ action: "visibility", id, active: !active });
              scan(false);
              await refresh();
            })
          }
        >
          {active ? "Pausar enlace" : "Reactivar enlace"}
        </button>
      </div>
      {guests && (
        <section className="mt-4 rounded-xl bg-secondary p-4">
          <h3 className="text-lg">
            {guests.filter((g) => g.attending).length} confirmaciones ·{" "}
            {guests.filter((g) => !g.attending).length} ausencias
          </h3>
          {product === "premium" && (
            <p>{guests.filter((g) => g.entered).length} ingresos registrados</p>
          )}
          {product === "premium" && active && (
            <>
              <form
                className="mt-4 flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(async () => {
                    const data = await request<{
                      duplicate: boolean;
                      name: string;
                    }>({ action: "admit", id, code: code.toUpperCase() });
                    say(
                      data.name +
                        (data.duplicate
                          ? " · Este pase ya fue usado."
                          : " · Ingreso registrado."),
                    );
                    write("");
                    await list();
                  });
                }}
              >
                <button
                  className="chip"
                  type="button"
                  onClick={() => scan(!camera)}
                >
                  <QrCode size={16} />
                  {camera ? "Cerrar cámara" : "Escanear QR"}
                </button>
                <input
                  className="field-input !w-48 uppercase"
                  placeholder="Código del pase"
                  aria-label="Código del pase"
                  pattern="[0-9a-fA-F]{12}"
                  required
                  maxLength={12}
                  value={code}
                  onChange={(e) => write(e.target.value.trim())}
                />
                <button className="pill" disabled={busy}>
                  Registrar ingreso
                </button>
              </form>
              {camera && <Scan onCode={receive} />}
            </>
          )}
          <ul className="mt-3 max-h-64 divide-y overflow-auto">
            {guests.map((person, i) => (
              <li className="flex justify-between gap-4 py-2 text-sm" key={i}>
                <span className="break-all">{person.name}</span>
                <strong className="shrink-0">
                  {person.entered
                    ? "Ingresó"
                    : person.attending
                      ? "Asistirá"
                      : "No asistirá"}
                </strong>
              </li>
            ))}
          </ul>
        </section>
      )}
      {message && (
        <p className="mt-3 break-words font-bold" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
