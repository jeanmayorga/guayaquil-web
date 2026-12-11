import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? process.env.SUPABASE_KEY;
export const writer = createClient(url!, key!, {
  auth: { persistSession: false },
  global: {
    headers: { "x-agenda-token": process.env.AGENDA_WRITE_TOKEN ?? "" },
  },
});
