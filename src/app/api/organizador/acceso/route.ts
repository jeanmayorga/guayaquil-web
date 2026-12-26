import { z } from "zod";
import { writer } from "@/scripts/writer";
import { arrivalInput, privateSignals } from "@/lib/organizer/plan-input";
import { account, problem, reply, sameSite } from "@/lib/organizer/session";

const credentials = z.strictObject({
  action: z.enum(["register", "login"]),
  shareActivity: z.literal(true).optional(),
  arrival: arrivalInput.optional().catch(undefined),
  email: z.email().max(254),
  password: z.string().min(1).max(72),
});

export async function POST(request: Request) {
  if (!sameSite(request)) return problem(403, "Origen no permitido.");
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    !Number(request.headers.get("content-length")) ||
    Number(request.headers.get("content-length")) > 2048
  )
    return problem(400, "Solicitud inválida.");
  const parsed = credentials.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return problem(400, "Revisa tu correo y contraseña.");
  const { action, email, password } = parsed.data;
  const register = action === "register";
  if (
    register &&
    (password.length < 10 || new TextEncoder().encode(password).length > 72)
  )
    return problem(
      400,
      "Usa una contraseña de al menos 10 caracteres y hasta 72 bytes.",
    );

  const { auth } = await account();
  const { data, error } = register
    ? await auth.signUp({ email, password })
    : await auth.signInWithPassword({ email, password });

  if (error?.status === 429)
    return problem(
      429,
      "Demasiados intentos. Espera unos minutos y vuelve a probar.",
    );
  if (error && (error.status ?? 500) < 500)
    return register
      ? problem(
          400,
          "No pudimos crear la cuenta. Revisa los datos o inicia sesión si ya tienes cuenta.",
        )
      : problem(401, "Correo o contraseña incorrectos.");
  // Only the trusted signup response can name a newly created account.
  // Reporting is optional and must never prevent login or confirmation.
  if (
    register &&
    !error &&
    data.user?.identities?.length &&
    parsed.data.shareActivity &&
    !privateSignals(request)
  ) {
    try {
      const { error: reportError } = await writer.rpc("record_plan_signup", {
        account_id: data.user.id,
        arrival: parsed.data.arrival ?? null,
      });
      if (reportError)
        console.warn("No se pudo registrar el origen de la cuenta.");
    } catch {
      console.warn("No se pudo registrar el origen de la cuenta.");
    }
  }
  if (register && !error && !data.session) return reply({ confirm: true });
  if (error || !data.session)
    return problem(
      503,
      "No pudimos iniciar la sesión. Intenta de nuevo en unos minutos.",
    );
  return reply({ ok: true });
}

export async function DELETE(request: Request) {
  if (!sameSite(request)) return problem(403, "Origen no permitido.");
  const client = await account();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error)
    return problem(503, "No se pudo cerrar la sesión. Vuelve a intentarlo.");
  return reply({ ok: true });
}
