self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) {}
  const title = data.title || "ريلز جديد";
  const options = {
    body: data.body || "اضغط لمشاهدة الفيديو",
    icon: data.image || "/icon-192.png",
    badge: "/icon-192.png",
    image: data.image || undefined,
    data: { url: data.url || "/" },
    tag: "kira-reel",
    renotify: true
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data && event.notification.data.url) || "/";
  const target = new URL(rawUrl, self.location.origin).href;
  event.waitUntil((async () => {
    const clientsList = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clientsList) {
      if (client.url === target && "focus" in client) return client.focus();
    }
    if (clients.openWindow) return clients.openWindow(target);
  })());
});
