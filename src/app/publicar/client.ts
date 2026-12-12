import type { OwnedEvent } from "@/lib/organizer/event";

export type Result = { event: OwnedEvent; cleanupPending: boolean };

export async function request<T>(
  path = "",
  data?: object,
  method = data ? "POST" : "GET",
): Promise<T> {
  return requestApi<T>("/api/organizador" + path, data, method);
}

export async function requestApi<T>(
  url: string,
  data?: object,
  method = data ? "POST" : "GET",
): Promise<T> {
  const file = data instanceof File;
  const response = await fetch(url, {
    method,
    body: file ? data : data ? JSON.stringify(data) : undefined,
    headers: data && !file ? { "Content-Type": "application/json" } : {},
    cache: "no-store",
  }).catch(() => null);
  const result = await response?.json().catch(() => null);
  if (!response?.ok || !result)
    throw new Error(
      result?.error ||
        "No pudimos conectar. Revisa tu conexión y vuelve a intentar.",
    );
  return result;
}
