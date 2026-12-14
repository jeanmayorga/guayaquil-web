export async function service<T = unknown>(input?: object): Promise<T> {
  const r = await fetch(
    "/api/servicios",
    input
      ? {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(input),
          keepalive: true,
        }
      : { cache: "no-store" },
  );
  const body = await r.json().catch(() => null);
  if (!r.ok || !body)
    throw Error(
      body?.error || "No pudimos completar la operación. Verifica tu conexión.",
    );
  return body;
}
