"use client";
import { routeSpace, routeUntil, salesEnd } from "@/lib/local/monigotes-ad";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard } from "lucide-react";
import {
  money,
  adPaymentLabel,
  products,
  includedTax,
  type Product,
  type Shop,
} from "@/lib/shop/model";
import { isService, slugs } from "@/lib/shop/services";
import { checkout } from "@/lib/shop/client";

export function SignIn({
  account,
  back,
  remember,
}: {
  account?: Shop;
  back: string;
  remember?: () => boolean;
}) {
  if (!account) return <p>Cargando cuenta…</p>;
  if (account.signed)
    return (
      <Link
        className="pill"
        href={"/cuenta?volver=" + back}
        onClick={(e) => {
          if (remember && !remember()) e.preventDefault();
        }}
      >
        Confirmar mi correo
      </Link>
    );
  return (
    <div className="flex flex-wrap items-center gap-4">
      {[
        ["/login", "Iniciar sesión"],
        ["/login?registro=1", "Crear cuenta"],
      ].map(([url, name]) => (
        <Link
          key={name}
          className={url === "/login" ? "pill" : "link-more"}
          href={url + (url.includes("?") ? "&" : "?") + "volver=" + back}
          onClick={(e) => {
            if (remember && !remember()) e.preventDefault();
          }}
        >
          {name}
        </Link>
      ))}
    </div>
  );
}
export function Pay({
  product,
  account,
  order,
  remember,
  disabled = false,
}: {
  product: Product;
  account?: Shop;
  order: object;
  remember?: () => boolean;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const price = products[product].cents;
  const seasonal =
    product === "sponsor" &&
    "target" in order &&
    order.target === routeSpace.id;
  useEffect(() => {
    function reset() {
      setBusy(false);
    }
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  if (seasonal && Date.now() >= salesEnd) return <p>Venta finalizada.</p>;
  return (
    <div className="mt-4 grid gap-3">
      <p className="text-sm">
        Pago único de <strong>{money(price)}</strong> con PayPhone. Incluye{" "}
        {money(includedTax(price))} de IVA.
      </p>
      {!account?.verified ? (
        <SignIn
          account={account}
          back={
            isService(product)
              ? slugs[product]
              : remember
                ? "invitaciones"
                : "espacios"
          }
          remember={remember}
        />
      ) : !account.enabled ? (
        <p>El pago está disponible en www.guayaquil.app.</p>
      ) : (
        <>
          <label className="flex items-start gap-2 text-sm">
            <input
              className="mt-1 size-4 shrink-0 accent-[var(--sea)]"
              type="checkbox"
              required
              key={product}
            />
            <span>
              {product === "sponsor"
                ? seasonal
                  ? "Autorizo un único pago por la publicación " +
                    routeUntil +
                    "."
                  : "Revisé mi anuncio. Autorizo el pago único por 30 días de publicación, sin renovación automática."
                : isService(product)
                  ? product === "poster"
                    ? "Tengo permiso para crear este afiche y revisé la muestra."
                    : "Tengo permiso para publicar los datos. El plan se renueva manualmente y los cambios se publican al pagar."
                  : remember
                    ? "Revisé los datos y tengo permiso para compartir el contenido."
                    : "Represento al titular de la ficha y revisé la vigencia."}{" "}
              Acepto los{" "}
              <Link target="_blank" href="/terminos" className="underline">
                términos
              </Link>
              .
            </span>
          </label>
          <button
            className="pill disabled:opacity-50"
            type="button"
            disabled={busy || disabled}
            onClick={async (e) => {
              if (!e.currentTarget.form?.reportValidity()) return;
              if (remember && !remember()) return;
              setBusy(true);
              setError("");
              try {
                await checkout({ ...order, product, consent: true });
              } catch (err) {
                setBusy(false);
                setError((err as Error).message);
              }
            }}
          >
            <CreditCard size={18} className="shrink-0" />
            {busy
              ? "Abriendo PayPhone…"
              : product === "sponsor"
                ? adPaymentLabel
                : "Pagar " + money(price) + " con tarjeta"}
          </button>
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </div>
  );
}
