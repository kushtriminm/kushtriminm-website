// Shows the notifications from Kushtrimi NM and opens the card when one is tapped.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Kushtrimi NM";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/klubi-icon-192.png",
      badge: "/klubi-icon-192.png",
      tag: data.tag || undefined,
      renotify: !!data.tag,
      data: { url: data.url || "/klubi/card" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/klubi/card", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if (w.url.startsWith(self.location.origin + "/klubi") && "focus" in w) {
          return w.navigate(target.href).then((c) => (c || w).focus()).catch(() => w.focus());
        }
      }
      return self.clients.openWindow(target.href);
    }),
  );
});
