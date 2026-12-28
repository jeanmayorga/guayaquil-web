import { routeSpace, routeUntil } from "@/lib/local/monigotes-ad";
import { z } from "zod";
import { paymentPath, campaignId } from "./payment-link";
import { adSpace } from "./advertising";
import { adPaymentLabel, products, money } from "../shop/model";
const notice = z.strictObject({
  campaign: campaignId,
  email: z.email().max(254),
  target: z.string(),
});
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export async function sendApproval(
  job: unknown,
  key: string,
  send: typeof fetch = fetch,
) {
  const row = notice.safeParse(job);
  if (!row.success || !key) return null;
  const { email, campaign, target } = row.data;
  const space = adSpace(target);
  if (!space) return null;
  const link = "https://www.guayaquil.app" + paymentPath(campaign);
  const price = money(products.sponsor.cents);
  const heading = "¡Tu anuncio fue aprobado!";
  const intro = "Ya puedes publicar tu anuncio en «" + space.name + "».";
  const terms =
    target === routeSpace.id
      ? "Pago único de $100 con IVA. Publicación desde la confirmación " +
        routeUntil +
        ". Inicia el pago antes de las 23:45 del 31 de diciembre, sujeto a disponibilidad."
      : "El pago único de " +
        price +
        " incluye IVA. Tu anuncio se publicará durante 30 días desde la confirmación de PayPhone, sin renovación automática.";
  const access =
    "Ingresa a Guayaquil.app con la cuenta que envió el anuncio. Revisa el mensaje y paga con tarjeta en PayPhone.";
  const note =
    "Si ya pagaste, consulta Mis compras antes de volver a intentarlo. Si no solicitaste este anuncio, ignora este correo.";
  const text = [
    heading,
    intro,
    terms,
    access,
    adPaymentLabel,
    link,
    note,
    "Guayaquil.app",
  ].join("\n\n");
  const html = `<div lang="es" style="max-width:520px;margin:24px auto;padding:28px;background:#f1faf7;color:#123534;border-radius:18px;font:16px/1.6 Arial,sans-serif">
 <strong style="font-size:20px">Guayaquil.app</strong><h1 style="font-size:27px;line-height:1.2">${heading}</h1>
 <p>${escape(intro)}</p><p>${terms}</p><p>${access}</p>
 <p style="margin:24px 0"><a style="display:inline-block;text-align:center;padding:13px 22px;border-radius:28px;background:#0b3b3c;color:#fff;text-decoration:none;font-weight:bold" href="${link}">${adPaymentLabel}</a></p>
 <p style="font-size:14px">${note}</p>
 <p style="font-size:13px">Si el botón no se abre, copia este enlace en tu navegador.</p>
 <a style="font-size:12px;word-break:break-all;color:#0b5757" href="${link}">${link}</a></div>`;
  try {
    const res = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
        "Idempotency-Key": "patrocinio/" + campaign,
      },
      body: JSON.stringify({
        from: "Guayaquil.app <cuenta@guayaquil.app>",
        to: [email],
        subject: heading,
        html,
        text,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const proof = z.object({ id: z.uuid() }).safeParse(await res.json());
    return proof.success ? proof.data.id : null;
  } catch {
    return null;
  }
}
