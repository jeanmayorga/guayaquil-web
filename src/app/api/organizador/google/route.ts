import { cookies } from "next/headers";
import { z } from "zod";
import { account, problem, reply } from "@/lib/organizer/session";
import { recordSignup } from "@/lib/organizer/signup";
import { arrivalInput, privateSignals } from "@/lib/organizer/plan-input";
import { readInput } from "@/lib/tickets/http";
import { returnPath, returnQuery } from "@/lib/weekly/return";

const callback = "/api/organizador/google";
const pending = "gye-google";
const source = z.strictObject({
  from: z.enum(["/login", "/publicar", "/tickets/revision"]),
  volver: z.string().max(100).nullable(),
  shareActivity: z.literal(true).optional(),
  arrival: arrivalInput.optional().catch(undefined),
});
const flow = source.extend({
  startedAt: z.number().optional(),
  flowId: z.string().min(1).max(64),
});

export async function POST(request: Request) {
  const input = await readInput(request, source);
  if (input instanceof Response) return input;
  const origin = request.headers.get("origin");
  if (
    origin !== "https://www.guayaquil.app" &&
    origin !== "http://localhost:3000"
  )
    return problem(403, "Para entrar con Google, abre www.guayaquil.app.");

  const { auth } = await account();
  const { data, error } = await auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: origin + callback },
  });
  if (error || !data.url || !data.flowId)
    return problem(503, "No pudimos abrir Google. Intenta de nuevo.");

  // El destino se queda en la web. Google y Supabase reciben una URL fija.
  const jar = await cookies();
  const share =
    input.from !== "/tickets/revision" &&
    input.shareActivity &&
    !privateSignals(request);
  jar.set(
    pending,
    JSON.stringify({
      from: input.from,
      volver: input.volver,
      flowId: data.flowId,
      ...(share
        ? { startedAt: Date.now(), shareActivity: true, arrival: input.arrival }
        : {}),
    }),
    {
      path: callback,
      httpOnly: true,
      secure: origin.startsWith("https:"),
      sameSite: "lax",
      maxAge: 600,
    },
  );
  return reply({ url: data.url });
}

function redirect(location: string) {
  return new Response(null, {
    status: 303,
    headers: {
      Location: location,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function GET(request: Request) {
  const jar = await cookies();
  const raw = jar.get(pending)?.value;
  jar.delete({ name: pending, path: callback });
  let context;
  try {
    context = flow.parse(JSON.parse(raw || "null"));
  } catch {
    return redirect("/login?google=error#");
  }

  const { from, volver, flowId } = context;
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  if (code && !params.has("error")) {
    const { auth } = await account();
    const result = await auth
      .exchangeCodeForSession(code, { flowId })
      .catch(() => null);
    if (result?.data.session) {
      if (from === "/tickets/revision") return redirect(from);
      const user = result.data.user;
      // Google can also sign in a returning member. Never infer their original source.
      if (
        user &&
        context.shareActivity &&
        context.startedAt &&
        !privateSignals(request) &&
        Date.parse(user.created_at) >= context.startedAt
      ) {
        await recordSignup(user.id, context.arrival);
      }
      return redirect(
        returnPath(volver) || (from === "/publicar" ? "/publicar" : "/cuenta"),
      );
    }
  }

  // No reenviar mensajes, fragmentos ni códigos del proveedor al navegador.
  const reason =
    params.get("error") === "access_denied" ? "cancelado" : "error";
  const query = new URLSearchParams(returnQuery(volver));
  query.set("google", reason);
  return redirect(from + "?" + query + "#");
}
