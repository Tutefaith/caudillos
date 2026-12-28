// Runs in the browser when a notice arrives, also with the game closed. It keeps
// nothing and does not touch what the page asks for.
const HOUR = /\{hora\}/g;

/** "hoy a las 18:40", in the time of the phone. */
function moment(at, now = new Date()) {
  const date = new Date(at),
    midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()),
    days = Math.round((midnight(date) - midnight(now)) / 864e5),
    time = date.toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
    day =
      ["hoy", "mañana"][days] ??
      "el " + date.toLocaleDateString("es-AR", { weekday: "long" });
  return `${day} a las ${time}`;
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let said = {};
  try {
    said = e.data.json();
  } catch {}
  // A browser takes the permit away from who receives something and shows nothing.
  const { at, body = "", tag, title = "Caudillos", world } = said;
  e.waitUntil(
    self.registration.showNotification(title, {
      badge: "/caudillos/insignia.png",
      body: body.replace(HOUR, () => moment(at)),
      data: { world },
      icon: "/caudillos/logo-192.png",
      lang: "es-AR",
      renotify: !!tag,
      tag: tag ?? "",
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const { world } = e.notification.data ?? {};
  e.waitUntil(
    (async () => {
      const pages = await self.clients.matchAll({
        includeUncontrolled: true,
        type: "window",
      });
      const game = pages.find((p) =>
        ["/", "/login"].includes(new URL(p.url).pathname),
      );
      if (game && !world) return game.focus();
      await self.clients.openWindow(
        "/login" + (world ? "?mundo=" + world : ""),
      );
    })(),
  );
});
