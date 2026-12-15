"use client";
import { eventPath } from "@/lib/urls";
import { useEffect, useState } from "react";
import {
  Minus,
  Plus,
  CalendarCheck2,
  MessageCircle,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import { styles } from "@/lib/weekly/model";
import { money, formatDate } from "@/lib/shop/model";
import {
  available,
  cart,
  cellphone,
  type Live,
  type Config,
} from "@/lib/shop/services";
import { service } from "./request";
type View<K extends Config["kind"]> = {
  data: Live;
  draft?: boolean;
  c: Extract<Config, { kind: K }>;
};

function Menu({ data, c, draft }: View<"menu">) {
  const [counts, set] = useState<number[]>([]);
  const [pick, select] = useState("");
  const categories = Array.from(new Set(c.items.map((i) => i.category)));
  const { total, lines } = cart(c.items, counts);
  const text = [
    "Hola, quisiera pedir en " + data.title,
    ...lines,
    "Total del menú " + money(total),
    "¿Me confirman disponibilidad y entrega?",
  ].join("\n");
  function add(i: number, n: number) {
    set(
      c.items.map((_, j) =>
        Math.min(30, Math.max(0, (counts[j] || 0) + (j === i ? n : 0))),
      ),
    );
  }
  return (
    <>
      <div className="flex flex-wrap gap-2 pb-4">
        {["", ...categories.filter(Boolean)].map((k) => (
          <button
            type="button"
            className={pick === k ? "pill" : "chip"}
            onClick={() => select(k)}
            key={k}
            aria-pressed={pick === k}
          >
            {k || "Todo"}
          </button>
        ))}
      </div>
      {categories
        .filter((g) => !pick || pick === g)
        .map((g) => (
          <section key={g} className="mb-5">
            <h3 className="border-b pb-2 text-xl">{g}</h3>
            {c.items.map(
              (it, i) =>
                it.category === g && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 border-b py-4"
                    key={i}
                  >
                    <div className="min-w-[8rem] flex-1">
                      <b>{it.name}</b>
                      <p className="text-sm text-muted-foreground">{it.info}</p>
                      <p className="sea mt-1 font-bold">{money(it.cents)}</p>
                    </div>
                    {it.available ? (
                      <div className="flex items-center gap-3 rounded-full bg-secondary p-1">
                        <button
                          type="button"
                          aria-label={"Quitar " + it.name}
                          onClick={() => add(i, -1)}
                          disabled={!counts[i]}
                          className="grid size-9 place-items-center rounded-full bg-background disabled:opacity-40"
                        >
                          <Minus size={17} />
                        </button>
                        <b>{counts[i] || 0}</b>
                        <button
                          type="button"
                          aria-label={"Añadir " + it.name}
                          disabled={counts[i] === 30}
                          onClick={() => add(i, 1)}
                          className="grid size-9 place-items-center rounded-full bg-background"
                        >
                          <Plus size={17} />
                        </button>
                      </div>
                    ) : (
                      <small>Agotado</small>
                    )}
                  </div>
                ),
            )}
          </section>
        ))}
      <div className="rounded-2xl bg-secondary p-4">
        {total ? (
          <>
            <h3 className="mb-2 text-xl">Tu pedido · {money(total)}</h3>
            {lines.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
            <p className="my-3 text-sm">
              El local confirmará el pedido y cualquier costo de entrega por
              WhatsApp.
            </p>
            {draft ? (
              <b>Pedido de muestra · Sin enviar</b>
            ) : (
              <a
                className="pill w-full"
                href={
                  "https://wa.me/" +
                  c.phone +
                  "?text=" +
                  encodeURIComponent(text)
                }
                rel="noopener"
                target="_blank"
              >
                <MessageCircle size={18} />
                Pedir por WhatsApp
              </a>
            )}
            <button
              type="button"
              className="mt-3 block text-sm underline"
              onClick={() => set([])}
            >
              Vaciar pedido
            </button>
          </>
        ) : (
          <p>Usa + para armar tu pedido.</p>
        )}
      </div>
    </>
  );
}

type Receipt = { receipt: string; at: string; guests: number };
function Reserve({ data, c, draft }: View<"booking">) {
  const [now, tick] = useState(0),
    [day, date] = useState(""),
    [slot, time] = useState(""),
    [party, size] = useState(Math.min(2, c.capacity));
  const [busy, wait] = useState(false),
    [msg, say] = useState(""),
    [result, done] = useState<Receipt>();
  const key = "gye-reserva-" + data.id;
  useEffect(() => {
    tick(Date.now());
    if (!draft)
      try {
        const stored = JSON.parse(localStorage.getItem(key) || "null");
        if (stored?.receipt && Date.parse(stored.at + ":00-05:00") > Date.now())
          done(stored);
      } catch {}
  }, [draft, key]);
  if (!now) return <p>Consultando turnos…</p>;
  const slots = available(c, data.used, data.expires_at, now).filter(
    (s) => s.free >= party,
  );
  const days = Array.from(new Set(slots.map((s) => s.at.slice(0, 10))));
  const selected = days.includes(day) ? day : days[0];
  const times = slots.filter((s) => s.at.startsWith(selected));
  const at = times.find((s) => s.at === slot)?.at || times[0]?.at;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (draft || busy || !at) return;
    const form = new FormData(e.currentTarget);
    say("");
    wait(true);
    try {
      const { receipt } = await service<{ receipt: string }>({
        id: data.id,
        action: "book",
        at,
        guests: party,
        name: form.get("name"),
        phone: cellphone(String(form.get("phone"))),
        consent: true,
      });
      const copy = { receipt, at, guests: party };
      done(copy);
      try {
        localStorage.setItem(key, JSON.stringify(copy));
      } catch {}
    } catch (err) {
      say((err as Error).message);
    } finally {
      wait(false);
    }
  }
  async function cancel() {
    if (
      !result ||
      !window.confirm("¿Cancelar esta reserva y liberar los cupos?")
    )
      return;
    wait(true);
    try {
      await service({ action: "cancel", id: data.id, booking: result.receipt });
      try {
        localStorage.removeItem(key);
      } catch {}
      done(undefined);
      say("Reserva cancelada. Actualiza para consultar los nuevos cupos.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div>
      {result ? (
        <div className="grid gap-3 rounded-2xl bg-secondary p-5">
          <CalendarCheck2 size={36} />
          <h3 className="text-xl">Reserva confirmada</h3>
          <p>
            {formatDate(result.at)} · {result.guests} personas
          </p>
          <b>Referencia {result.receipt.slice(0, 8).toUpperCase()}</b>
          <p className="text-sm">
            Guarda esta pantalla. Puedes cancelar desde este navegador antes del
            turno.
          </p>
          <button
            type="button"
            className="chip"
            disabled={busy}
            onClick={cancel}
          >
            Cancelar reserva
          </button>
        </div>
      ) : (
        <form className="grid min-w-0 gap-4" onSubmit={submit}>
          <label>
            Personas
            <select
              className="field-input"
              value={Math.min(party, c.capacity)}
              onChange={(e) => size(+e.target.value)}
            >
              {Array.from({ length: Math.min(20, c.capacity) }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
          {!at ? (
            <p>
              No hay turnos para este grupo. Consulta otra cantidad de personas.
            </p>
          ) : (
            <>
              <label>
                Fecha en Guayaquil
                <select
                  className="field-input"
                  value={selected}
                  onChange={(e) => date(e.target.value)}
                >
                  {days.map((d) => (
                    <option value={d} key={d}>
                      {new Date(d + "T12:00Z").toLocaleDateString("es-EC", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        timeZone: "UTC",
                      })}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap gap-2">
                {times.map((t) => (
                  <button
                    type="button"
                    key={t.at}
                    className={at === t.at ? "pill" : "chip"}
                    aria-pressed={at === t.at}
                    onClick={() => time(t.at)}
                  >
                    {t.at.slice(-5)} · {t.free} libres
                  </button>
                ))}
              </div>
              {draft ? (
                <p className="rounded-xl bg-secondary p-3 text-sm">
                  Muestra de disponibilidad. Aquí los clientes ingresarán sus
                  datos y confirmarán su mesa.
                </p>
              ) : (
                <>
                  <label>
                    Nombre
                    <input
                      autoComplete="name"
                      className="field-input"
                      required
                      name="name"
                      minLength={2}
                      maxLength={80}
                    />
                  </label>
                  <label>
                    WhatsApp de Ecuador
                    <input
                      className="field-input"
                      type="tel"
                      required
                      autoComplete="tel"
                      name="phone"
                      maxLength={18}
                      placeholder="09XXXXXXXX"
                    />
                  </label>
                  <label className="flex items-start gap-2 text-sm">
                    <input className="mt-1" type="checkbox" required />
                    <span>
                      Acepto compartir mis datos con el local para gestionar
                      esta reserva.{" "}
                      <Link
                        target="_blank"
                        className="underline"
                        href="/politica-de-privacidad"
                      >
                        Privacidad
                      </Link>
                    </span>
                  </label>
                  <button className="pill" disabled={busy}>
                    {busy ? "Confirmando…" : "Confirmar reserva gratis"}
                  </button>
                </>
              )}
            </>
          )}
        </form>
      )}
      {msg && (
        <p role="status" className="mt-3">
          {msg}{" "}
          <button className="underline" onClick={() => location.reload()}>
            Actualizar
          </button>
        </p>
      )}
    </div>
  );
}
function Profile({ data, draft, c }: View<"profile">) {
  useEffect(() => {
    if (draft) return;
    const key = "visita-" + data.id;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    service({ action: "visit", id: data.id }).catch(() => {});
  }, [data.id, draft]);
  return (
    <>
      {c.phone && (
        <a
          className="chip mb-6"
          href={draft ? undefined : "https://wa.me/" + c.phone}
        >
          <MessageCircle size={16} />
          Contactar por WhatsApp
        </a>
      )}
      <h3 className="mb-3 text-xl">Próximos eventos</h3>
      {data.events.length ? (
        data.events.map((e) => (
          <a
            key={e.slug}
            className="flex items-center justify-between gap-3 border-t py-4"
            href={draft ? undefined : eventPath(e)}
            onClick={() => {
              if (!draft)
                service({ action: "click", id: data.id }).catch(() => {});
            }}
          >
            <span>
              <b className="sea text-sm">{formatDate(e.at)}</b>
              <strong className="my-1 block text-lg">{e.name}</strong>
              {e.venue}
            </span>
            <ArrowUpRight className="shrink-0" />
          </a>
        ))
      ) : (
        <p>Pronto anunciaremos nuevas fechas.</p>
      )}
    </>
  );
}
export function Showcase({
  data,
  draft = false,
}: {
  data: Live;
  draft?: boolean;
}) {
  const c = data.config,
    palette =
      styles[
        c.kind === "profile" ? c.theme : c.kind === "menu" ? "rio" : "sol"
      ];
  return (
    <article className="paper min-w-0 overflow-hidden [overflow-wrap:anywhere]">
      <header
        className="relative isolate overflow-hidden p-6 sm:p-8"
        style={{ color: palette.light, background: palette.base }}
      >
        <div
          className="absolute -right-10 -top-16 -z-10 size-44 rounded-full border-[30px] opacity-50"
          style={{ borderColor: palette.accent }}
        />
        <p className="text-xs font-bold uppercase tracking-widest">
          {c.kind === "booking"
            ? "Reserva tu mesa"
            : c.kind === "menu"
              ? "Nuestra carta"
              : "Agenda del organizador"}
        </p>
        <h2 className="mb-2 mt-5 text-3xl sm:text-4xl">
          {c.kind === "profile" ? c.name : data.title}
        </h2>
        <p className="text-white">{c.kind === "profile" ? c.bio : c.intro}</p>
      </header>
      <div className="p-4 sm:p-6">
        {data.related && (
          <Link
            href={data.relatedPath ?? "/s/" + data.related}
            className="link-more mb-4 inline-flex text-sm"
          >
            {c.kind === "menu" ? "Reservar mesa →" : "Consultar el menú →"}
          </Link>
        )}
        {c.kind === "menu" ? (
          <Menu c={c} data={data} draft={draft} />
        ) : c.kind === "profile" ? (
          <Profile c={c} data={data} draft={draft} />
        ) : (
          <Reserve key={c.capacity} c={c} data={data} draft={draft} />
        )}
      </div>
    </article>
  );
}
