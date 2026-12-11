self.addEventListener("push", (event) => {
  const { title, body, slug } = event.data.json();
  const url = slug && /^[\w-]+$/.test(slug) ? "/events/" + slug : "/events";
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
