"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  boards,
  postLink,
  jobDetails,
  boardInput,
  type Topic,
  type Listing,
  type Submission,
} from "@/lib/local/board";
import { reportUrl } from "@/lib/contact";
import { cellphone } from "@/lib/shop/services";
import { useShop } from "@/lib/shop/client";
import { SignIn } from "@/app/espacios/Pay";
import { normalize } from "@/lib/local/barrios";
async function request(params: object) {
  const r = await fetch("/api/comunidad", {
    method: "POST",
    body: JSON.stringify(params),
    headers: { "Content-Type": "application/json" },
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "No se pudo actualizar.");
  return data;
}
export function Entries({ rows, kind }: { rows: Listing[]; kind: Topic }) {
  const [q, set] = useState(""),
    [filter, select] = useState("");
  const matches = rows.filter(
    ({ content: c }) =>
      (!filter || filter === c.category) &&
      normalize([c.name, c.zone, c.description, ...c.items].join(" ")).includes(
        normalize(q),
      ),
  );
  return (
    <section className="my-7">
      <div className="mb-6 grid gap-3 md:grid-cols-[2fr_1fr]">
        <label>
          Buscar por nombre o sector
          <input
            type="search"
            className="field-input"
            value={q}
            placeholder="Buscar en Guayaquil"
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          Categoría
          <select
            className="field-input"
            value={filter}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">Todas</option>
            {Array.from(new Set(rows.map((p) => p.content.category)))
              .sort()
              .map((x) => (
                <option key={x}>{x}</option>
              ))}
          </select>
        </label>
      </div>
      <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
        {matches.map((p) => {
          const c = p.content,
            sample = p.id.startsWith("guia-");
          return (
            <article
              key={p.id}
              id={p.id}
              className="paper flex min-w-0 scroll-mt-8 flex-col gap-3 break-words p-5"
            >
              <p className="eyebrow">
                {c.category} · {c.zone}
              </p>
              <h3 className="text-2xl">
                {p.path ? (
                  <Link className="hover:underline" href={p.path}>
                    {c.name}
                  </Link>
                ) : (
                  c.name
                )}
              </h3>
              <p>{c.description}</p>
              {c.items.length > 0 && (
                <ul className="grid gap-1.5 border-t py-3 text-sm font-semibold">
                  {c.items.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              )}
              {p.expires && (
                <small>
                  Hasta el {p.expires.split("-").reverse().join("/")}
                </small>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-3">
                <a
                  href={postLink(p)}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="link-more"
                >
                  {sample
                    ? "Ver referencia"
                    : c.phone
                      ? "WhatsApp"
                      : kind === "marca"
                        ? "Ver catálogo"
                        : "Ver convocatoria"}{" "}
                  ↗
                </a>
                {!sample && c.phone && c.url && (
                  <a
                    className="underline"
                    href={c.url}
                    rel="noopener noreferrer nofollow"
                    target="_blank"
                  >
                    Sitio web
                  </a>
                )}
                {!sample && (
                  <a
                    className="text-sm underline"
                    href={reportUrl(
                      c.name,
                      "https://www.guayaquil.app" +
                        (p.path || "/" + boards[kind].path + "#" + p.id),
                    )}
                  >
                    Reportar
                  </a>
                )}
                <small>
                  {sample ? "Selección editorial" : "Ficha revisada"}
                </small>
              </div>
            </article>
          );
        })}
      </div>
      {!matches.length && (
        <p className="rounded-2xl bg-secondary p-5">
          {rows.length
            ? "Prueba otra búsqueda."
            : "Todavía no hay publicaciones activas en esta sección."}
        </p>
      )}
    </section>
  );
}
export function Propose({ kind }: { kind: Topic }) {
  const { account, error } = useShop(),
    meta = boards[kind];
  const [key, reload] = useState(0),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      data = new FormData(form);
    const value = (name: string) => String(data.get(name) || "").trim();
    const content = {
      name: value("name"),
      zone: value("zone"),
      description: value("description").replace(/\s+/g, " "),
      category: value("category"),
      phone: cellphone(value("phone")),
      url: value("url"),
      until: value("until"),
      items:
        kind === "empleo"
          ? jobDetails(value("company"), value("shift"), value("pay"))
          : value("items")
              .split("\n")
              .map((i) => i.trim())
              .filter(Boolean),
    };
    if (!content.url && !content.phone) {
      say("Indica un enlace o un WhatsApp comercial.");
      return;
    }
    if (
      !boardInput.safeParse({ action: "send", kind, content, consent: true })
        .success
    ) {
      say(
        kind === "marca"
          ? "Revisa el WhatsApp, el enlace https y la longitud del catálogo. Cada línea debe tener entre 2 y 110 caracteres."
          : "Revisa el enlace https, las fechas y los textos. Evita datos personales, enlaces en la descripción o solicitudes de pago.",
      );
      return;
    }
    wait(true);
    say("");
    try {
      await request({ action: "send", kind, content, consent: true });
      form.reset();
      say("Recibimos tu ficha. El equipo la revisará antes de publicarla.");
      reload((k) => k + 1);
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section
      id="registrar"
      className="my-9 scroll-mt-8 rounded-3xl bg-secondary p-5 md:p-8"
    >
      <h2 className="section-title">{meta.cta}</h2>
      <p className="my-3">
        Registro gratuito con revisión editorial. Publica solo información
        autorizada para difusión pública.
      </p>
      {kind !== "marca" && (
        <p className="mb-4 text-sm">
          Comparte un enlace público seguro (https). Omite teléfonos, correos,
          documentos, cuentas bancarias y domicilios. Retira el aviso cuando se
          resuelva.
        </p>
      )}
      {error ? (
        <p>{error}</p>
      ) : !account?.verified ? (
        <SignIn account={account} back={meta.path} />
      ) : (
        <>
          <form onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2">
            <label>
              {meta.name}
              <input
                className="field-input"
                name="name"
                required
                minLength={2}
                maxLength={85}
              />
            </label>
            <label>
              Sector de Guayaquil
              <input
                className="field-input"
                name="zone"
                required
                minLength={2}
                maxLength={65}
              />
            </label>
            <label>
              Categoría
              <select className="field-input" name="category">
                {meta.categories.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {kind === "marca" ? (
              <label>
                WhatsApp comercial (opcional)
                <input
                  className="field-input"
                  type="tel"
                  name="phone"
                  placeholder="09XXXXXXXX"
                  maxLength={18}
                />
              </label>
            ) : (
              <label>
                Vigencia (máximo 90 días)
                <input
                  className="field-input"
                  type="date"
                  required
                  name="until"
                />
              </label>
            )}
            <label>
              {meta.description}
              <textarea
                className="field-input p-3"
                name="description"
                required
                minLength={15}
                maxLength={380}
                rows={4}
              />
            </label>
            {kind === "empleo" ? (
              <>
                {[
                  ["company", "Empresa", "Nombre comercial del empleador"],
                  [
                    "shift",
                    "Horario y modalidad",
                    "Días, turno y lugar de trabajo",
                  ],
                  ["pay", "Remuneración", "Monto o rango y periodo de pago"],
                ].map(([key, label, hint]) => (
                  <label key={key}>
                    {label}
                    <input
                      required
                      name={key}
                      minLength={2}
                      maxLength={90}
                      className="field-input"
                      placeholder={hint}
                    />
                  </label>
                ))}
              </>
            ) : (
              <label>
                {meta.catalog} · Una línea por dato, hasta 8
                <textarea
                  className="field-input p-3"
                  name="items"
                  rows={4}
                  maxLength={880}
                  required={kind === "marca"}
                />
              </label>
            )}
            <label className="md:col-span-2">
              Enlace{" "}
              {kind === "marca"
                ? "al catálogo o red social (opcional si tienes WhatsApp)"
                : kind === "causa"
                  ? "público de la iniciativa o del aviso original"
                  : "oficial de la vacante para postular"}
              <input
                className="field-input"
                type="url"
                required={kind !== "marca"}
                placeholder="https://"
                name="url"
                maxLength={450}
              />
            </label>
            <label className="flex items-start gap-2 text-sm md:col-span-2">
              <input className="mt-1" required type="checkbox" />
              <span>
                Represento a esta iniciativa de Guayaquil. Autorizo la
                publicación de la ficha y sus datos de contacto. Acepto los{" "}
                <Link target="_blank" href="/terminos" className="underline">
                  términos
                </Link>
                .
              </span>
            </label>
            <button disabled={busy} className="pill w-fit">
              {busy ? "Enviando…" : "Enviar a revisión"}
            </button>
          </form>
          {msg && (
            <p role="status" className="mt-4">
              {msg}
            </p>
          )}
          <Board key={key} kind={kind} />
        </>
      )}
    </section>
  );
}
export function Board({ kind }: { kind?: Topic }) {
  const [data, set] = useState<Submission[]>(),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    let alive = true;
    request(kind ? { action: "mine", kind } : { action: "desk" })
      .then((d) => {
        if (alive) set(d);
      })
      .catch((e) => say(e.message));
    return () => {
      alive = false;
    };
  }, [kind]);
  async function action(action: string, id: string) {
    if (
      !window.confirm(
        action === "approve"
          ? "¿Confirmas que verificaste identidad, contacto, contenido y vigencia para publicar esta ficha?"
          : "¿Confirmas que quieres retirar o rechazar la ficha?",
      )
    )
      return;
    wait(true);
    say("");
    try {
      await request({ action, id });
      set(await request(kind ? { action: "mine", kind } : { action: "desk" }));
      say("Estado actualizado.");
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="mt-6 grid gap-4">
      <h3 className="text-xl">
        {kind ? "Mis fichas" : "Revisión de la comunidad"}
      </h3>
      {!kind && (
        <p>
          Confirma la identidad de quien publica y la relación con Guayaquil.
          Comprueba los enlaces en fuentes oficiales. Rechaza pagos por
          postular, captación de datos privados y recaudaciones sin verificar.
        </p>
      )}
      {msg && <p role="status">{msg}</p>}
      {data?.length === 0 && <p>No hay fichas para mostrar.</p>}
      {data?.map((p) => (
        <article
          key={p.id}
          className="paper grid min-w-0 gap-2 break-words p-4"
        >
          <p className="eyebrow">
            {boards[p.kind].label} ·{" "}
            {
              {
                pending: "En revisión",
                approved: "Aprobada",
                rejected: "Rechazada",
                closed: "Retirada",
              }[p.status]
            }
          </p>
          <h4 className="text-lg">
            {p.content.name} · {p.content.zone}
          </h4>
          <p>
            {p.content.category} · {p.content.description}
          </p>
          <p>{p.content.items.join(" · ")}</p>
          <p className="break-all">
            {p.contact} {p.content.phone} {p.content.url} {p.expires}
          </p>
          <div className="flex flex-wrap gap-2">
            {kind ? (
              ["approved", "pending"].includes(p.status) && (
                <button
                  className="chip"
                  disabled={busy}
                  onClick={() => action("withdraw", p.id)}
                >
                  Retirar ficha
                </button>
              )
            ) : p.status === "pending" ? (
              <>
                <button
                  className="pill"
                  disabled={busy}
                  onClick={() => action("approve", p.id)}
                >
                  Verificada · Aprobar
                </button>
                <button
                  className="chip"
                  disabled={busy}
                  onClick={() => action("reject", p.id)}
                >
                  Rechazar
                </button>
              </>
            ) : (
              <button
                className="chip"
                disabled={busy}
                onClick={() => action("close", p.id)}
              >
                Retirar
              </button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
