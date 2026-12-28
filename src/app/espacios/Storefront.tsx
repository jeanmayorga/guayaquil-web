"use client";
import { routeOrder, routeUntil, salesEnd } from "@/lib/local/monigotes-ad";
import Link from "next/link";
import { forOrder } from "@/lib/local/advertising";
import { useEffect, useState } from "react";
import { checkout, useShop, request } from "@/lib/shop/client";
import {
  formatDate,
  isInvitation,
  products,
  money,
  type Space,
  type Order,
} from "@/lib/shop/model";
import { isService, servicePath } from "@/lib/shop/services";
import { Pay, SignIn } from "./Pay";
import { Attendance } from "./Attendance";

function Placement({
  space,
  account,
  pending,
}: {
  space: Space;
  account: NonNullable<ReturnType<typeof useShop>["account"]>;
  pending: boolean;
}) {
  const event = space.product === "event";
  const limit = space.cutoff ? Date.parse(space.cutoff) : Infinity;
  const product = products[space.product];
  return (
    <form
      className="paper min-w-0 p-5"
      onSubmit={(e) => e.preventDefault()}
      id={space.target}
    >
      <p className="eyebrow">{product.name}</p>
      <h3 className="my-3 break-words text-2xl">{space.title}</h3>
      {space.until ? (
        <p>Espacio activo hasta el {formatDate(space.until)}.</p>
      ) : pending ? (
        <a className="link-more" href="#pedidos">
          Revisar pago pendiente ↓
        </a>
      ) : limit < Date.now() + 900000 ? (
        <p>El evento está por comenzar.</p>
      ) : (
        <>
          <p>
            {event
              ? "Prioridad en Descubrir hasta 7 días"
              : "Prioridad en Dónde comer y Descubrir por 30 días"}{" "}
            desde el pago confirmado.
          </p>
          {event && space.cutoff && (
            <p className="mt-2 font-semibold">
              Termina el{" "}
              {formatDate(
                new Date(
                  Math.min(limit, Date.now() + 7 * 86400000),
                ).toISOString(),
              )}{" "}
              si pagas ahora. El límite es el inicio del evento.
            </p>
          )}
          <Pay
            product={space.product}
            account={account}
            order={{ action: "space", target: space.target }}
          />
        </>
      )}
    </form>
  );
}
export function Purchase({
  order,
  refresh,
}: {
  order: Order;
  refresh: () => Promise<void>;
}) {
  const [busy, wait] = useState(false),
    [msg, say] = useState("");
  const invite = isInvitation(order.product);
  const space =
    order.product === "sponsor" ? forOrder(order.target) : undefined;
  async function act(action: "resume" | "check") {
    wait(true);
    say("");
    try {
      if (action === "resume") {
        await checkout({ action, id: order.id });
        return;
      }
      const data = await request<{ status: string }>({ action, id: order.id });
      if (data.status === "pending")
        say(
          "Aún pendiente. Si ya pagaste, verifica otra vez sin volver a pagar. Los enlaces sin transacción se liberan al verificar después de 15 minutos.",
        );
      await refresh();
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <article className="paper min-w-0 p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">
            {order.target === routeOrder
              ? "Publicidad en Monigotes"
              : products[order.product].name}
          </p>
          <h3 className="my-2 break-words text-2xl">{order.title}</h3>
        </div>
        <b>
          {money(order.cents)} ·{" "}
          {
            { paid: "Pagado", failed: "Sin completar", pending: "Pendiente" }[
              order.status
            ]
          }
        </b>
      </div>
      <p className="break-words text-xs text-muted-foreground">
        {formatDate(order.created_at)} · {order.reference}
      </p>
      {space && (
        <p className="my-2 font-semibold">
          {space.name} · {order.target === routeOrder ? routeUntil : "30 días"}
        </p>
      )}
      {order.status === "paid" &&
        (invite ? (
          <Attendance order={order} refresh={refresh} />
        ) : order.product === "sponsor" ? (
          <div className="mt-4 grid justify-items-start gap-3">
            <p>
              Anuncio pagado{" "}
              {order.target === routeOrder
                ? routeUntil
                : "hasta el " + formatDate(order.expires_at!)}
              . Sin renovación automática.
            </p>
            {space && (
              <Link className="pill" href={space.path}>
                Ver mi anuncio
              </Link>
            )}
            <Link href="/negocios#solicitudes" className="link-more">
              Mis anuncios
            </Link>
          </div>
        ) : order.product === "poster" ? (
          <div className="mt-4 flex flex-wrap gap-3">
            {(["story", "post", "link"] as const).map((format, i) => (
              <a
                className={i === 0 ? "pill" : "chip"}
                key={format}
                href={
                  "/api/carteleras/afiche?id=" + order.id + "&format=" + format
                }
                target={i === 2 ? "_blank" : undefined}
                rel="noopener"
                download={i !== 2}
              >
                {["Historia PNG", "Publicación PNG", "Abrir evento"][i]}
              </a>
            ))}
          </div>
        ) : isService(order.product) ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            Período hasta el {formatDate(order.expires_at!)}
            <Link
              className="pill"
              href={
                servicePath(order.product) +
                "?ficha=" +
                encodeURIComponent(order.target.split(":")[1])
              }
            >
              Administrar servicio
            </Link>
          </div>
        ) : (
          <p className="mt-3">
            Vigencia contratada hasta el {formatDate(order.expires_at!)}.{" "}
            <Link
              href={order.product === "business" ? "/comer" : "/descubrir"}
              className="link-more"
            >
              Ver directorio
            </Link>
          </p>
        ))}
      {order.status === "pending" && (
        <div className="mt-4 flex flex-wrap gap-3">
          <button className="pill" disabled={busy} onClick={() => act("check")}>
            Verificar pago
          </button>
          {(order.target !== routeOrder || Date.now() < salesEnd) &&
            Date.now() - Date.parse(order.created_at) < 600000 && (
              <button
                className="chip"
                disabled={busy}
                onClick={() => act("resume")}
              >
                Continuar en PayPhone
              </button>
            )}
        </div>
      )}
      {order.status === "failed" && (
        <Link
          href={
            order.product === "sponsor"
              ? "/negocios#solicitudes"
              : isService(order.product)
                ? servicePath(order.product)
                : invite
                  ? "/invitaciones"
                  : "#fichas"
          }
          className="link-more mt-4"
        >
          Volver a intentar
        </Link>
      )}
      {msg && (
        <p role="status" className="mt-3">
          {msg}
        </p>
      )}
    </article>
  );
}
export function Storefront() {
  const { account, error, refresh } = useShop();
  const [back, setBack] = useState(false);
  useEffect(() => {
    const returned = new URLSearchParams(location.search).has("pago");
    setBack(returned);
    if (account && (returned || location.hash))
      document
        .getElementById(returned ? "pedidos" : location.hash.slice(1))
        ?.scrollIntoView({ block: "start" });
  }, [account]);
  if (error)
    return (
      <p className="my-6" role="alert">
        {error}
      </p>
    );
  if (!account)
    return (
      <p className="my-6" role="status">
        Cargando tus espacios…
      </p>
    );
  return (
    <>
      <section id="fichas" className="mt-10 scroll-mt-5">
        <h2 className="section-title">Destacar una ficha aprobada</h2>
        <p className="mb-5 mt-2 max-w-3xl text-muted-foreground">
          Los destacados aparecen con la etiqueta Publicidad en el orden
          sugerido. Compartes el espacio con otros anunciantes. La compra no
          garantiza visitas ni ventas.
        </p>
        {!account.verified ? (
          <SignIn account={account} back="espacios" />
        ) : account.spaces.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {account.spaces.map((space) => (
              <Placement
                key={space.target}
                space={space}
                account={account}
                pending={account.orders.some(
                  (o) => o.target === space.target && o.status === "pending",
                )}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-secondary p-5">
            Todavía no tienes fichas aprobadas disponibles. Consulta el estado
            en{" "}
            <Link className="link-more" href="/publicar">
              Mis eventos
            </Link>{" "}
            o en{" "}
            <Link className="link-more" href="/negocios#editor">
              Mis negocios
            </Link>
            .
          </p>
        )}
      </section>
      <section id="pedidos" className="mt-10 scroll-mt-5">
        <h2 className="section-title">Mis compras e invitados</h2>
        {back && (
          <p role="status" className="mt-4 rounded-xl bg-secondary p-4">
            Volviste de PayPhone. Revisa el estado de tu pedido. Si ya pagaste y
            continúa pendiente, pulsa Verificar pago de inmediato.
          </p>
        )}
        <div className="mt-5 grid gap-4">
          {!account.signed ? (
            <Link className="link-more" href="/login?volver=espacios">
              Entra para ver tus compras
            </Link>
          ) : account.orders.length ? (
            account.orders.map((o) => (
              <Purchase key={o.id} order={o} refresh={refresh} />
            ))
          ) : (
            <p>Aquí aparecerán tus pedidos, enlaces y descargas.</p>
          )}
        </div>
      </section>
    </>
  );
}
