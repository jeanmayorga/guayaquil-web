"use client";
import { routeSpace, routeUntil } from "@/lib/local/monigotes-ad";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Pay } from "@/app/espacios/Pay";
import { Purchase } from "@/app/espacios/Storefront";
import { useShop } from "@/lib/shop/client";
import { community } from "@/lib/city/social";
import { adSpace } from "@/lib/local/advertising";
import { campaignId, payBack } from "@/lib/local/payment-link";
type Campaign = {
  id: string;
  kind: string;
  status: string;
  target: string;
  details: { product: string; title: string; order?: string };
  expires_at?: string;
};
export function Payment() {
  const id = campaignId.safeParse(useSearchParams().get("solicitud"));
  return id.success ? (
    <Review key={id.data} id={id.data} />
  ) : (
    <p>
      Este enlace está incompleto. Abre Mis anuncios para buscar tu anuncio.
    </p>
  );
}
function Review({ id }: { id: string }) {
  const { account, error, refresh } = useShop();
  const [ad, set] = useState<Campaign | null>(),
    [problem, say] = useState("");
  useEffect(() => {
    if (!account?.verified) return;
    let alive = true;
    community<{ rows: Campaign[] }>({ action: "mine" })
      .then(({ rows }) => {
        if (alive)
          set(
            rows.find(
              (r) =>
                r.id === id &&
                r.kind === "campaign" &&
                r.details.product === "sponsor",
            ) ?? null,
          );
      })
      .catch((e) => {
        if (alive) say(e.message);
      });
    return () => {
      alive = false;
    };
  }, [account, id]);
  if (error || problem) return <p role="alert">{error || problem}</p>;
  if (!account) return <p role="status">Consultando la cuenta…</p>;
  if (!account.verified)
    return (
      <section className="paper p-6">
        <h2 className="text-2xl">Accede con la cuenta que envió el anuncio</h2>
        <p className="my-4">
          Revisa el espacio aprobado y el importe de $100 antes de continuar a
          PayPhone.
        </p>
        <Link
          className="pill"
          href={
            (account.signed ? "/cuenta" : "/login") + "?volver=" + payBack(id)
          }
        >
          {account.signed ? "Confirmar mi correo" : "Iniciar sesión para pagar"}
        </Link>
      </section>
    );
  if (ad === undefined) return <p role="status">Buscando la solicitud…</p>;
  if (!ad)
    return (
      <p>
        La solicitud no está disponible en esta cuenta. Verifica que estés
        usando el correo que recibió el enlace.
      </p>
    );
  const order = account.orders.find(
    (o) =>
      o.product === "sponsor" &&
      o.campaign === id &&
      (o.status === "paid" || o.status === "pending"),
  );
  if (ad.status !== "approved")
    return (
      <p>
        Este anuncio no está disponible para pago. Consulta su estado en Mis
        solicitudes.
      </p>
    );
  if (order) return <Purchase order={order} refresh={refresh} />;
  const space = adSpace(ad.target);
  if (!space || ad.expires_at || ad.details.order)
    return (
      <p>
        Esta solicitud ya no requiere pago. Revisa el estado en Mis compras.
      </p>
    );
  return (
    <form className="paper p-6" onSubmit={(e) => e.preventDefault()}>
      <p className="eyebrow">
        Anuncio aprobado · {space.id === routeSpace.id ? routeUntil : "30 días"}
      </p>
      <h2 className="my-3 text-2xl">{space.name}</h2>
      <p className="break-words rounded-xl bg-secondary p-4">
        <strong>Publicidad</strong> · {ad.details.title}
      </p>
      <p className="mt-4">
        {space.id === routeSpace.id
          ? "La publicación empieza cuando PayPhone confirma tu pago, sujeto a disponibilidad."
          : "Los 30 días empiezan cuando PayPhone confirma tu pago."}
      </p>
      <Pay
        account={account}
        product="sponsor"
        order={{ action: "sponsor", target: space.id, campaign: id }}
      />
    </form>
  );
}
