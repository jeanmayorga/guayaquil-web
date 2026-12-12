import { imageName } from "@/lib/organizer/event";
import { account } from "@/lib/organizer/session";
import { objectRequest } from "@/lib/organizer/storage";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const headers = {
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Type": "image/webp",
  };
  if (!imageName.test(name))
    return new Response(null, { status: 404, headers });
  const { auth } = await account();
  const {
    data: { session },
  } = await auth.getSession();
  // S3 valida el token. Sin sesión solo se pueden leer imágenes publicadas.
  const response = await objectRequest(
    name,
    session?.access_token || process.env.NEXT_PUBLIC_SUPABASE_KEY!,
    "GET",
  );
  if (!response.ok)
    return new Response(null, {
      status: response.status >= 500 ? 503 : 404,
      headers,
    });
  return new Response(response.body, { headers });
}
