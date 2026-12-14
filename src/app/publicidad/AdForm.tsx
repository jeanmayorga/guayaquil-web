"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, CircleCheck, Mail, MapPin } from "lucide-react";
import { useShop } from "@/lib/shop/client";
import { community } from "@/lib/city/social";
import { adSpaces, adSpace } from "@/lib/local/advertising";
import { SignIn } from "../espacios/Pay";
const groups = [
  "Secciones",
  "Barrios",
  "Rutas del pasaporte",
  "Categorías de Descubrir",
];
const group = (id: string) =>
  id.startsWith("gye-barrio-")
    ? 1
    : id.startsWith("gye-ruta-")
      ? 2
      : id.startsWith("gye-")
        ? 0
        : 3;
export function AdForm() {
  const params = useSearchParams();
  const initial =
    adSpace(params.get("espacio") ?? params.get("patrocinar")) ?? adSpaces[0];
  return <Builder key={initial.id} initial={initial} />;
}
function Builder({ initial }: { initial: (typeof adSpaces)[number] }) {
  const { account, error } = useShop();
  const [space, select] = useState(initial),
    [title, write] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, say] = useState(""),
    [done, finish] = useState(false);
  const key = (id: string) => "gye-anuncio-" + id;
  useEffect(() => {
    try {
      const draft = sessionStorage.getItem(key(initial.id));
      if (draft) {
        write(draft.slice(0, 120));
        sessionStorage.removeItem(key(initial.id));
      }
    } catch {}
  }, [initial]);
  function remember() {
    try {
      sessionStorage.setItem(key(space.id), title);
    } catch {}
    return true;
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!account?.verified || busy) return;
    if (title.trim().length < 3 || /[<>]/.test(title)) {
      say("Escribe el nombre de tu marca y un mensaje sin los signos < o >.");
      return;
    }
    setBusy(true);
    say("");
    try {
      await community({
        action: "campaign",
        target: space.id,
        details: { product: "sponsor", title: title.trim(), rate: 5 },
      });
      finish(true);
    } catch (e) {
      say((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (done)
    return (
      <section role="status" className="paper space-y-4 p-6 sm:p-8">
        <CircleCheck className="sea" size={38} />
        <h2 className="section-title">Recibimos tu anuncio</h2>
        <p>
          Revisaremos tu solicitud para <strong>{space.name}</strong>. Cuando la
          aprobemos, recibirás el enlace para pagar los $100 en el correo de tu
          cuenta.
        </p>
        <p>No se ha realizado ningún cobro.</p>
        <Link href="/negocios#solicitudes" className="pill">
          Ver mis anuncios
        </Link>
      </section>
    );
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.1fr_1fr]">
      <form
        onSubmit={submit}
        aria-labelledby="crear-anuncio"
        className="paper grid min-w-0 gap-5 p-5 sm:p-7"
      >
        <h2 id="crear-anuncio" className="text-2xl">
          Crea tu anuncio
        </h2>
        <label className="font-bold">
          ¿Dónde quieres aparecer?
          <select
            disabled={busy}
            className="field-input mt-2"
            name="target"
            value={space.id}
            onChange={(e) => select(adSpace(e.target.value) ?? initial)}
          >
            {groups.map((g, i) => (
              <optgroup key={g} label={g}>
                {adSpaces
                  .filter((p) => group(p.id) === i)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="font-bold">
          Nombre de tu negocio y mensaje
          <input
            name="title"
            className="field-input mt-2"
            value={title}
            disabled={busy}
            required
            minLength={3}
            maxLength={120}
            onChange={(e) => write(e.target.value)}
            placeholder="Ej. Café del Río · Desayunos desde las 7"
          />
          <span className="mt-2 block text-right text-xs font-normal text-muted-foreground">
            {title.length} / 120 caracteres
          </span>
        </label>
        {error ? (
          <p role="alert">{error}</p>
        ) : !account?.verified ? (
          <div className="grid gap-3">
            <p className="text-sm">
              Puedes preparar tu anuncio aquí.{" "}
              {account?.signed
                ? "Confirma tu correo"
                : "Inicia sesión o crea una cuenta"}{" "}
              para enviarlo a revisión.
            </p>
            <SignIn
              account={account}
              back={"anuncio-" + space.id}
              remember={remember}
            />
          </div>
        ) : (
          <>
            <label className="flex items-start gap-2 text-sm">
              <input className="mt-1" type="checkbox" required />
              Represento a esta marca y autorizo el uso de este mensaje como
              publicidad.
            </label>
            <button disabled={busy} className="pill w-fit">
              {busy ? "Enviando…" : "Enviar anuncio a revisión"}
            </button>
          </>
        )}
        {notice && <p role="alert">{notice}</p>}
      </form>
      <aside className="grid min-w-0 gap-4 rounded-3xl bg-secondary p-5 sm:p-7">
        <p className="eyebrow">
          <MapPin size={16} /> Vista previa · {space.name}
        </p>
        <div className="paper min-w-0 break-words p-5">
          <strong>Publicidad</strong> ·{" "}
          {title.trim() || "Café del Río · Desayunos desde las 7"}
        </div>
        <Link
          className="link-more w-fit"
          href={space.path}
          target="_blank"
          rel="noopener"
        >
          Ver dónde aparecerá <ArrowUpRight size={16} />
        </Link>
        <div className="mt-1 flex items-start gap-3 border-t pt-4">
          <Mail className="sea shrink-0" />
          <div>
            <h2 className="text-xl">Recibe el enlace de pago</h2>
            <p className="mt-1 text-sm leading-relaxed">
              La revisión es gratuita. Cuando aprobemos tu mensaje, te
              enviaremos un correo para pagar $100 con PayPhone. La publicación
              empieza al confirmarse el pago y termina a los 30 días, sin
              renovación automática.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
