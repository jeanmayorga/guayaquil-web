import { AwsClient } from "aws4fetch";
import type { SupabaseClient } from "@supabase/supabase-js";
import { imageName } from "./event";

// La API S3 de Supabase verifica el JWT de la sesión y aplica las políticas del bucket.
export async function objectRequest(
  name: string,
  token: string,
  method: "GET" | "PUT" | "DELETE",
  data?: Uint8Array,
) {
  if (!imageName.test(name)) throw new Error("Nombre de imagen inválido");
  const project = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
  const hosted = project.hostname.endsWith(".supabase.co");
  const ref = hosted ? project.hostname.split(".")[0] : "stub";
  const endpoint = hosted
    ? "https://" + ref + ".storage.supabase.co"
    : project.origin;
  const client = new AwsClient({
    service: "s3",
    region: hosted ? process.env.SUPABASE_S3_REGION || "us-west-1" : "local",
    accessKeyId: ref,
    secretAccessKey: process.env.NEXT_PUBLIC_SUPABASE_KEY!,
    sessionToken: token,
    retries: 1,
  });
  return client.fetch(endpoint + "/storage/v1/s3/agenda-afiches/" + name, {
    method,
    ...(data && { headers: { "Content-Type": "image/webp" }, body: new Uint8Array(data) }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
}

export async function removeDiscarded(db: SupabaseClient, token: string) {
  const { data, error } = await db.rpc("discarded_event_images");
  if (error) throw error;
  for (const name of data as string[]) {
    const response = await objectRequest(name, token, "DELETE");
    if (!response.ok && response.status !== 404) throw new Error("Error de S3");
  }
}
