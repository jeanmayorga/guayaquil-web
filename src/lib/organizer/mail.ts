import { Webhook } from "standardwebhooks";
import { z } from "zod";

const notification = z.object({
  user: z.object({ email: z.email().max(254) }),
  email_data: z.object({
    email_action_type: z.enum(["signup", "magiclink", "recovery"]),
    token: z.string().regex(/^\d{6,10}$/),
  }),
});
function error(code: number, message: string) {
  return Response.json(
    { error: { http_code: code, message } },
    { status: code },
  );
}

// El cuerpo se valida antes de interpretar destinatario, acción o código.
export async function deliverCode(
  request: Request,
  secret: string,
  key: string,
  send: typeof fetch = fetch,
) {
  const id = request.headers.get("webhook-id");
  if (
    !id ||
    id.length > 200 ||
    Number(request.headers.get("content-length")) > 65536
  )
    return error(400, "Solicitud inválida");
  if (!secret || !key) return error(503, "Correo no configurado");
  let payload;
  try {
    payload = new Webhook(secret).verify(
      await request.text(),
      Object.fromEntries(request.headers),
    );
  } catch {
    return error(401, "Firma inválida o vencida");
  }
  const parsed = notification.safeParse(payload);
  if (!parsed.success) return error(422, "Acción de correo no admitida");
  const { user, email_data } = parsed.data;
  const reset = email_data.email_action_type === "recovery";
  const subject = reset ? "Recupera tu contraseña" : "Confirma tu correo";
  const link =
    "https://www.guayaquil.app/cuenta?codigo=1" + (reset ? "&recuperar=1" : "");
  const text = [
    subject + " en Guayaquil.app",
    "Tu código de un solo uso es " + email_data.token,
    "Escríbelo en la pestaña donde lo pediste o abre " + link,
    "Utiliza únicamente el último código solicitado. Si caducó, solicita otro desde la misma página.",
    "No compartas tu código con nadie. Si no lo pediste, puedes ignorar este mensaje.",
  ].join("\n\n");
  try {
    const result = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        "Idempotency-Key": "cuenta/" + id,
      },
      body: JSON.stringify({
        from: "Guayaquil.app <cuenta@guayaquil.app>",
        to: [user.email],
        subject: subject + " · Guayaquil.app",
        text,
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (result.ok) return Response.json({});
    console.warn("Correo de cuenta rechazado", result.status);
  } catch {
    console.warn("Correo de cuenta sin respuesta");
  }
  return error(503, "No se pudo entregar el correo");
}
