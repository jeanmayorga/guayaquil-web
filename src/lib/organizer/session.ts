import { createServerClient } from "@supabase/ssr";
import { createClient, type User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY!;

export async function account() {
  const jar = await cookies();
  return createServerClient(url, key, {
    cookieOptions: {
      name: "gye-organizador",
      httpOnly: true,
      sameSite: "lax",
      secure:
        process.env.NODE_ENV === "production" &&
        !process.env.NEXT_PUBLIC_URL?.startsWith("http://localhost"),
    },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        for (const { name, value, options } of values)
          jar.set(name, value, options);
      },
    },
  });
}

function googlePhoto(...candidates: unknown[]) {
  for (const value of candidates) {
    if (typeof value !== "string" || !URL.canParse(value)) continue;
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      /^lh\d+\.googleusercontent\.com$/.test(url.hostname) &&
      !url.port &&
      !url.username &&
      !url.password
    )
      return url.href;
  }
  return null;
}

export function googleProfile(identities: User["identities"]) {
  const profile = identities?.find(
    (identity) => identity.provider === "google",
  )?.identity_data;
  const text = (value: unknown) =>
    typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  const displayName =
    text(profile?.full_name) ||
    text(profile?.name) ||
    [text(profile?.given_name), text(profile?.family_name)]
      .filter(Boolean)
      .join(" ");
  return {
    displayName: displayName || null,
    avatarUrl: googlePhoto(profile?.picture, profile?.avatar_url),
  };
}

export async function organizer() {
  const { auth } = await account();
  const {
    data: { user },
  } = await auth.getUser();
  if (!user?.email_confirmed_at || !user.email || user.is_anonymous)
    return null;
  const {
    data: { session },
  } = await auth.getSession();
  if (!session) return null;
  // La sesión verifica la identidad. La clave adicional solo viaja a PostgREST.
  const token = session.access_token;
  const db = createClient(url, key, {
    accessToken: async () => token,
    global: {
      headers: { "x-agenda-token": process.env.AGENDA_WRITE_TOKEN ?? "" },
    },
  });
  const providers = user.identities?.map(({ provider }) => provider) ?? [];
  return {
    db,
    token,
    email: user.email,
    id: user.id,
    providers,
    ...googleProfile(user.identities),
  };
}

export function sameSite(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  return (
    !!host &&
    (origin === "https://" + host ||
      (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) &&
        origin === "http://" + host))
  );
}

export function reply(body: object, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function problem(status: number, message: string) {
  return reply({ error: message }, status);
}
