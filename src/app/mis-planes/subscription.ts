const key = "guayaquil:avisos";
type Settings = {
  token: string;
  scope?: string;
  news: boolean;
  weekly?: boolean;
  weeklyCinema?: boolean;
};
export function settings(): Settings | null {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
async function request(payload: object, method = "POST") {
  const res = await fetch("/api/events/alerts", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw Error("No se pudieron actualizar los avisos");
}
export function supported() {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window,
  );
}
export async function subscribe(
  saved: string[],
  news: boolean,
  weekly = false,
  weeklyCinema = false,
  scope?: string,
) {
  if (!supported())
    throw Error("Usa un navegador compatible con notificaciones.");
  if ((await Notification.requestPermission()) !== "granted")
    throw Error(
      "Los avisos están bloqueados. Puedes permitirlos en tu navegador.",
    );
  const previous = settings();
  const config = {
    token: previous?.token ?? crypto.randomUUID(),
    news,
    weekly,
    weeklyCinema,
  };
  localStorage.setItem(key + "-pending", config.token);
  await navigator.serviceWorker.register("/push.js");
  const reg = await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    }));
  try {
    await request({ ...config, saved, subscription: sub.toJSON() });
    localStorage.setItem(key, JSON.stringify({ ...config, scope }));
    localStorage.removeItem(key + "-pending");
    window.dispatchEvent(new Event("avisos"));
  } catch (err) {
    if (!previous) await sub.unsubscribe();
    throw err;
  }
}
export async function unsubscribe() {
  const config = settings();
  if (!config) return;
  await request({ token: config.token }, "DELETE");
  localStorage.removeItem(key);
  window.dispatchEvent(new Event("avisos"));
  const reg = await navigator.serviceWorker?.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  await sub?.unsubscribe();
}
let queue = Promise.resolve();
export function syncSaved(saved: string[], scope?: string) {
  const config = settings();
  if (!config || config.scope !== scope) return Promise.resolve();
  queue = queue
    .catch(() => {})
    .then(async () => {
      if (settings()?.token !== config.token || settings()?.scope !== scope)
        return;
      await request({ token: config.token, saved }, "PATCH");
    });
  return queue;
}
