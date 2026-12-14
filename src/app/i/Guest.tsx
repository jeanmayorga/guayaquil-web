"use client";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Card } from "../invitaciones/Card";
import type { Design, Answer } from "@/lib/shop/model";
import { request } from "@/lib/shop/client";

type Reply = {
  design: Design;
  answer: Answer | null;
  closed: boolean;
  premium: boolean;
};
function Ticket({ code }: { code: string }) {
  const [image, set] = useState("");
  useEffect(() => {
    let alive = true;
    import("qrcode")
      .then((m) =>
        m.toDataURL(code, { width: 280, margin: 3, errorCorrectionLevel: "M" }),
      )
      .then((src) => {
        if (alive) set(src);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [code]);
  return (
    <div className="mt-4 text-center">
      <h3>Tu pase personal</h3>
      {image && (
        <a download="pase.png" href={image} className="mx-auto block w-fit">
          <span
            className="block size-52 bg-cover"
            style={{ backgroundImage: "url(" + image + ")" }}
            role="img"
            aria-label="Código QR de ingreso"
          />
          <span className="link-more">Descargar QR</span>
        </a>
      )}
      <p className="my-2 font-mono text-lg tracking-widest">{code}</p>
      <p className="text-sm">
        Guarda el pase y muéstralo en la entrada. Solo admite un ingreso.
      </p>
    </div>
  );
}
export function Guest() {
  const [record, set] = useState<Reply>(),
    [error, warn] = useState(""),
    [identity, identify] = useState<{ share: string; guest: string }>(),
    [busy, wait] = useState(false),
    [name, rename] = useState("");
  useEffect(() => {
    let live = true;
    function open() {
      const share = location.hash.slice(1);
      if (!/^[a-f\d-]{36}$/.test(share)) {
        warn("El enlace está incompleto. Solicita la invitación original.");
        return;
      }
      const key = "gye-rsvp-" + share;
      let guest = crypto.randomUUID() as string;
      try {
        guest = localStorage.getItem(key) || guest;
        localStorage.setItem(key, guest);
      } catch {}
      const who = { share, guest };
      identify(who);
      request<Reply>({ action: "view", ...who })
        .then((data) => {
          if (live) {
            set(data);
            rename(data.answer?.name || "");
          }
        })
        .catch((e) => {
          if (live) warn(e.message);
        });
    }
    open();
    function reload() {
      location.reload();
    }
    window.addEventListener("hashchange", reload);
    return () => {
      live = false;
      window.removeEventListener("hashchange", reload);
    };
  }, []);
  if (!record)
    return (
      <p role="status" className="wrap py-16">
        {error || "Abriendo tu invitación…"}
      </p>
    );
  const answer = record.answer;
  async function send(attending: boolean) {
    wait(true);
    warn("");
    try {
      const response = await request<Reply>({
        action: "rsvp",
        ...identity,
        name,
        attending,
      });
      set((prev) => prev && { ...prev, answer: response.answer });
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="google-auto-adsense-exclude mx-auto max-w-[510px] px-4 py-8">
      <Card d={record.design} />
      <section className="paper mx-auto mt-6 max-w-[460px] p-6">
        <h1 className="text-2xl">
          {answer?.entered
            ? "Ingreso registrado"
            : record.closed
              ? "Confirmaciones cerradas"
              : "¿Nos acompañas?"}
        </h1>
        {answer && (
          <p className="mt-3 flex items-center gap-2 font-bold">
            <Check size={18} />
            {answer.name} · {answer.attending ? "Asistiré" : "No podré asistir"}
          </p>
        )}
        {answer?.code && !answer.entered && <Ticket code={answer.code} />}
        {!answer?.entered && !record.closed && (
          <form
            className="mt-4 grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(true);
            }}
          >
            <label>
              Tu nombre
              <input
                className="field-input mt-2"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
            <p className="text-sm text-muted-foreground">
              El anfitrión verá tu nombre y respuesta. Puedes cambiarla en este
              navegador.
              {record.premium &&
                " Cada persona debe confirmar desde su dispositivo para recibir su pase."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy} className="pill">
                {answer ? "Actualizar y asistir" : "Sí, asistiré"}
              </button>
              <button
                disabled={busy}
                type="button"
                className="chip"
                onClick={(e) => {
                  if (e.currentTarget.form?.reportValidity()) void send(false);
                }}
              >
                No podré asistir
              </button>
            </div>
          </form>
        )}
        {error && (
          <p className="mt-3" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  );
}
