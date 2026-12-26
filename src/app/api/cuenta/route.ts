import { z } from "zod";
import { account, organizer, problem, reply } from "@/lib/organizer/session";
import { readInput } from "@/lib/tickets/http";

export async function GET() {
  const session = await organizer();
  if (!session) return problem(401, "Vuelve a iniciar sesión.");
  const { data, error } = await session.db.rpc("city_member", {
    input: { action: "mine" },
  });
  if (error || !data)
    return problem(503, "No pudimos consultar los datos de acceso.");
  return reply({
    email: session.email,
    google: session.providers.includes("google"),
    emailLogin: session.providers.includes("email"),
    verified: data.verified === true,
    team: data.team === true,
  });
}

const input = z.strictObject({
  email: z.email().max(254),
  mode: z.enum(["confirm", "reset"]),
  token: z
    .string()
    .regex(/^\d{6,10}$/)
    .optional(),
  password: z
    .string()
    .min(10)
    .refine((v) => new TextEncoder().encode(v).length <= 72)
    .optional(),
});
export async function POST(request: Request) {
  const data = await readInput(request, input);
  if (data instanceof Response) return data;
  const { email, mode, token, password } = data;
  const { auth } = await account();
  if (!token) {
    const { error } =
      mode === "reset"
        ? await auth.resetPasswordForEmail(email)
        : await auth.signInWithOtp({
            email,
            options: { shouldCreateUser: false },
          });
    if (error?.status === 429)
      return problem(429, "Espera antes de solicitar otro código.");
    if (error && (error.status || 500) >= 500)
      return problem(503, "No se pudo enviar el código. Vuelve a intentarlo.");
    return reply({
      message: "Si existe una cuenta, recibirás un código en tu correo.",
    });
  }
  if (mode === "reset" && !password)
    return problem(422, "Escribe una nueva contraseña.");
  const checked = await auth.verifyOtp({
    email,
    token,
    type: mode === "reset" ? "recovery" : "email",
  });
  if (checked.error || !checked.data.session)
    return problem(400, "Código incorrecto o vencido.");
  if (mode === "reset") {
    const { error } = await auth.updateUser({ password });
    if (error)
      return problem(
        422,
        "No se pudo actualizar la contraseña. Solicita otro código y usa una contraseña diferente.",
      );
  }
  const user = await organizer();
  if (!user || user.email.toLowerCase() !== email.toLowerCase())
    return problem(401, "Vuelve a iniciar sesión.");
  const { error } = await user.db.rpc("city_member", {
    input: { action: "confirmed", email: user.email },
  });
  if (error)
    return problem(
      503,
      "El correo se validó, pero falta registrar la confirmación. Contacta al equipo.",
    );
  return reply({ ok: true });
}
