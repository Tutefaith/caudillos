import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { ability, describe, matches } from "../src/push.js";

const PushManager = class {};
const browser = (userAgent, more = {}, permission = "default") => ({
  navigator: { userAgent, platform: "", maxTouchPoints: 0, ...more },
  Notification: { permission },
  PushManager,
});
const serviceWorker = {};

test("Cada navegador recibe la explicación que le toca", () => {
  assert.equal(ability(browser("Android", { serviceWorker })), "si");
  assert.equal(
    ability(browser("Android", { serviceWorker }, "denied")),
    "bloqueado",
  );
  const { navigator } = browser("iPhone", { serviceWorker });
  // An iPhone has none of this until the game is on its home screen.
  assert.equal(ability({ navigator }), "instalar");
  assert.equal(
    ability(browser("iPhone", { serviceWorker, standalone: true })),
    "si",
  );
  assert.equal(
    ability({ navigator: { ...navigator, standalone: true } }),
    "no",
  );
  const ipad = { platform: "MacIntel", maxTouchPoints: 5, serviceWorker };
  assert.equal(
    ability({ navigator: browser("Mac", ipad).navigator }),
    "instalar",
  );
  assert.equal(ability(browser("Mac")), "no");
});
test("Se nota si el equipo se activó con otra clave", () => {
  const key = Buffer.from([4, 250, 251, 252]).toString("base64url"),
    own = (list) => ({
      options: { applicationServerKey: Uint8Array.from(list).buffer },
    });
  assert.equal(matches(own([4, 250, 251, 252]), key), true);
  assert.equal(matches(own([4, 250, 251, 253]), key), false);
  assert.equal(matches({ options: {} }, key), true);
  assert.equal(matches(null, key), false);
  assert.equal(describe(null), undefined);
});

/** The worker of the browser, with a phone that writes down what it shows. */
function worker(pages = []) {
  const on = {},
    shown = [],
    opened = [];
  const self = {
    addEventListener: (what, fn) => (on[what] = fn),
    clients: {
      matchAll: async () => pages,
      openWindow: async (url) => opened.push(url),
    },
    registration: {
      showNotification: async (title, options) =>
        shown.push({ title, ...options }),
    },
  };
  const code = readFileSync(
    new URL("../public/avisos.js", import.meta.url),
    "utf8",
  );
  vm.runInNewContext(code, { self, URL, Date });
  const fire = async (what, event) => {
    let done;
    on[what]({ ...event, waitUntil: (p) => (done = p) });
    await done;
  };
  return { fire, opened, shown };
}
test("El aviso dice la hora del teléfono", async () => {
  const { fire, shown } = worker();
  const say = (said) => fire("push", { data: { json: () => said } });
  const at = new Date();
  at.setHours(18, 5, 0, 0);
  const body = "Persona1. Llegada: {hora}.";
  await say({ at: +at, body, tag: "ataque-1", title: "Viene un ataque" });
  await say({ at: at.setDate(at.getDate() + 1), body });
  assert.equal(shown[0].body, "Persona1. Llegada: hoy a las 18:05.");
  assert.equal(shown[0].renotify, true);
  assert.equal(shown[1].body, "Persona1. Llegada: mañana a las 18:05.");
  // Even if it makes no sense: a silent one costs the permission.
  await fire("push", { data: null });
  assert.equal(shown[2].title, "Caudillos");
});
test("Al tocarlo se vuelve al juego", async () => {
  const touch = (world) => ({
    notification: { close() {}, data: { world } },
  });
  let focused = 0;
  const page = (path) => ({
    url: "https://caudillos.xyz" + path,
    focus: async () => focused++,
  });
  const open = worker([page("/privacidad"), page("/")]);
  await open.fire("notificationclick", touch());
  assert.equal(focused, 1);
  assert.deepEqual(open.opened, []);
  await open.fire("notificationclick", touch("doble"));
  assert.deepEqual(open.opened, ["/login?mundo=doble"]);
  const closed = worker([page("/privacidad")]);
  await closed.fire("notificationclick", touch());
  assert.deepEqual(closed.opened, ["/login"]);
});
