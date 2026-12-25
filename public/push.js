self.addEventListener("push", (event) => {
  const { title, body, slug, weekend, path } = event.data.json();
  const url =
    path === "/mis-planes" || path === "/cine"
      ? path
      : weekend
        ? "/planes/fin-de-semana"
        : typeof path === "string" &&
            /^\/(eventos|futbol|cine)\/[a-z0-9-]+$/.test(path)
          ? path
          : slug && /^[\w-]+$/.test(slug)
            ? "/events/" + slug
            : "/eventos";
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      data: url,
      tag: "agenda-" + slug,
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data, self.location.origin);
  if (url.origin === self.location.origin)
    event.waitUntil(self.clients.openWindow(url.href));
});
