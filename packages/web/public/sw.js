self.addEventListener("push", (event) => {
  const { title, body, tag } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      icon: "/icon-192.png",
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const tab = tabs.find((t) => new URL(t.url).pathname === "/");
      if (tab) {
        await tab.focus();
        tab.postMessage("open-circles");
      } else await self.clients.openWindow("/?circles=1");
    })(),
  );
});
