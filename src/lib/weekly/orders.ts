import type { SupabaseClient } from "@supabase/supabase-js";
import { writer } from "@/scripts/writer";
import { problem } from "@/lib/organizer/session";
import { config, verify } from "./payphone";

export async function member(db: SupabaseClient, input: object) {
  const { data, error } = await db.rpc("weekly_member", { input });
  if (!error) return data;
  switch (error.code) {
    case "PT403":
    case "42501":
      return problem(403, "Verifica tu correo y tus permisos para continuar.");
    case "PT404":
      return problem(404, "No se encontró tu pedido.");
    case "PT422":
      return problem(422, "Revisa la selección y las horas de las funciones.");
    case "PT429":
      return problem(
        429,
        "Alcanzaste el límite de pedidos. Vuelve a intentarlo más tarde.",
      );
    case "PT409":
      return problem(
        409,
        "El pedido cambió. Actualiza tus carteleras antes de continuar.",
      );
    default:
      return problem(
        503,
        "No se pudieron consultar tus carteleras. Vuelve a intentarlo.",
      );
  }
}
export async function reconcile(reference: string, id?: number) {
  const c = config();
  if (!c) return "pending";
  const check = await writer.rpc("weekly_gateway", {
    input: { action: "find", reference },
  });
  if (check.error) return "pending";
  if (check.data.status !== "pending") return check.data.status;
  const input = await verify(c, reference, id);
  if (!input) return "pending";
  const result = await writer.rpc("weekly_gateway", { input });
  return result.error ? "pending" : result.data.status;
}
