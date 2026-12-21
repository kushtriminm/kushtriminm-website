// Shows the notifications of the Agent panel (new requests) and opens the panel when one is tapped.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Kushtrimi Agent", {
      body: data.body || "",
      icon: "/klubi-icon-192.png",
      badge: "/klubi-icon-192.png",
      tag: data.tag || undefined,
      renotify: !!data.tag,
      requireInteraction: true,
      data: { url: data.url || "/agent-ctp0mmf8c0ho" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/agent-ctp0mmf8c0ho", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if (w.url.startsWith(self.location.origin + "/agent-ctp0mmf8c0ho") && "focus" in w) return w.focus();
      }
      return self.clients.openWindow(target.href);
    }),
  );
});
