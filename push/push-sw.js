"use strict";

function safeImage(value) {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    var url = new URL(value, self.location.origin);
    if (url.origin !== self.location.origin || !/^https?:$/.test(url.protocol)) return undefined;
    return url.href;
  } catch (e) {
    return undefined;
  }
}

self.addEventListener("push", function (event) {
  var data = {
    title: "Jogos Mods Global",
    body: "Você tem uma nova notificação.",
    url: "/"
  };

  try {
    if (event.data) {
      var payload = event.data.json();
      if (payload && typeof payload === "object") data = Object.assign(data, payload);
    }
  } catch (e) {
    if (event.data) data.body = event.data.text() || data.body;
  }

  var icon = "/imagens/Preview.jpg";
  var options = {
    body: String(data.body || "Você tem uma nova notificação."),
    icon: icon,
    badge: icon,
    image: safeImage(data.image || data.imageUrl || data.cover || data.coverUrl),
    data: {
      url: typeof data.url === "string" && data.url.charAt(0) === "/" ? data.url : "/"
    },
    renotify: false
  };

  if (!options.image) delete options.image;
  if (data.tag) options.tag = String(data.tag).slice(0, 100);

  event.waitUntil(
    self.registration.showNotification(
      String(data.title || "Jogos Mods Global"),
      options
    )
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var target = event.notification.data && event.notification.data.url || "/";
  var url = new URL(target, self.location.origin).href;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (new URL(list[i].url).origin === self.location.origin && "focus" in list[i]) {
          list[i].navigate(url);
          return list[i].focus();
        }
      }
      return clients.openWindow(url);
    })
  );
});
