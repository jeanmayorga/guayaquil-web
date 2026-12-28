"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useShop } from "@/lib/shop/client";
import { routeSpace, routeUntil, salesEnd } from "@/lib/local/monigotes-ad";
import { SignIn } from "@/app/espacios/Pay";
import { endpoint, useSlot } from "./Slot";
export function Offer() {
  const slot = useSlot();
  const { account, error } = useShop();
  const [remaining, set] = useState<number>();
  const [busy, wait] = useState(false),
    [notice, say] = useState(""),
    [done, finish] = useState(false);
  useEffect(() => {
    const tick = () =>
      set(Math.max(0, Math.ceil((salesEnd - Date.now()) / 60000)));
    tick();
    const timer = setInterval(tick, 10000);
    return () => clearInterval(timer);
  }, []);
  if (done)
    return (
      <div className="paper p-5" role="status">
        Solicitud enviada. Si se aprueba, recibirás un enlace de pago por
        correo.{" "}
        <Link className="link-more" href="/negocios#solicitudes">
          Mis anuncios
        </Link>
      </div>
    );
  if (remaining === 0 || slot?.state === "closed")
    return <p>La venta de este espacio terminó.</p>;
  if (slot?.state === "reserved" || slot?.state === "paid")
    return (
      <p>
        Este espacio ya está{" "}
        {slot.state === "paid" ? "vendido" : "reservado para pago"}.{" "}
        <Link href="/espacios#pedidos" className="link-more">
          Mis compras
        </Link>
      </p>
    );
  if (!slot || remaining === undefined)
    return (
      <p role="status">
        Comprobando disponibilidad… Si no carga, actualiza la página.
      </p>
    );
  return (
    <section className="paper space-y-4 p-5">
      <h2 className="text-2xl font-bold">$100 USD · IVA incluido</h2>
      <p>
        Tu anuncio se mostrará desde la confirmación del pago{" "}
        <strong>{routeUntil}</strong>. Pago único con PayPhone, sin renovación.
      </p>
      <p className="sea font-bold">
        Quedan {Math.floor(remaining / 60)} h y {remaining % 60} min para
        iniciar el pago.
      </p>
      <p>
        Ventas hasta las 23:45 del 31 de diciembre. La solicitud requiere
        revisión y no reserva el espacio. Solo una marca puede iniciar el pago a
        la vez.
      </p>
      <details>
        <summary className="pill w-full justify-center">
          Comprar espacio · $100
        </summary>
        {error ? (
          <p>{error}</p>
        ) : !account?.verified ? (
          <div className="my-4">
            <p className="mb-3">
              Accede con tu cuenta confirmada para enviar tu anuncio a revisión.
            </p>
            <SignIn account={account} back={"anuncio-" + routeSpace.id} />
          </div>
        ) : (
          <form
            className="mt-5 grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const body = new FormData(e.currentTarget);
              wait(true);
              say("");
              try {
                const r = await fetch(endpoint, { method: "POST", body });
                const result = await r.json();
                if (r.ok) finish(true);
                else say(result.error);
              } catch {
                say("No se pudo enviar. Revisa Mis anuncios antes de repetir.");
              } finally {
                wait(false);
              }
            }}
          >
            <label>
              Negocio y mensaje
              <input
                name="title"
                className="field-input"
                required
                minLength={3}
                maxLength={90}
              />
            </label>
            <label>
              Web con https:// o WhatsApp ecuatoriano (09XXXXXXXX)
              <input
                name="link"
                className="field-input"
                required
                maxLength={400}
              />
            </label>
            <label>
              Logo JPG, PNG o WebP · hasta 3 MB
              <input
                className="block w-full"
                type="file"
                name="image"
                required
                accept="image/jpeg,image/png,image/webp"
              />
            </label>
            <label>
              <input type="checkbox" required name="consent" /> Represento al
              negocio y autorizo la publicación del mensaje, logo y enlace.
            </label>
            <button className="pill" disabled={busy}>
              {busy ? "Enviando…" : "Enviar a revisión sin cobro"}
            </button>
            <p>Si se aprueba, recibirás el enlace para pagar por correo.</p>
            <p role="alert">{notice}</p>
          </form>
        )}
      </details>
    </section>
  );
}
