import { writer } from "@/scripts/writer";
import type { Arrival } from "@/lib/city/acquisition";

// Account ID comes exclusively from Supabase Auth. A reporting failure must
// not interrupt either sign-in flow or expose profile data in logs.
export async function recordSignup(id: string, arrival?: Arrival) {
  try {
    const { error } = await writer.rpc("record_plan_signup", {
      account_id: id,
      arrival: arrival ?? null,
    });
    if (!error) return;
  } catch {
    /* best effort */
  }
  console.warn("No se pudo registrar el origen de la cuenta.");
}
