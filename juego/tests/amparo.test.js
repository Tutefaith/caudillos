import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inSight, moment, shelter } from "../src/amparo.js";
import { rulebook } from "../src/game.js";
import { phoneNotices } from "../src/push.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const HOUR = 3_600_000,
  NOW = new Date(2026, 11, 29, 22, 30).getTime();
/** The browser's memory, as a player would have it. */
function memory(kept = null) {
  const box = { getItem: () => kept, setItem: (_, v) => (kept = v) };
  return () => box;
}
const town = (id, name, store, more = {}) => ({
  id,
  city: 0,
  name,
  levels: [2, 1, 1, 1, 1, store],
  res: [500, 500, 500, 500, 500],
  ...more,
});
/** One caudillo whose protection ends in so many hours. */
function game(hours, { towns = [town(1, "Rincón", 0)], ...more } = {}) {
  const at = { now: NOW },
    state = { shield: NOW + hours * HOUR, towns };
  const truce = shelter({
    bell: () => true,
    clockTag: (t) => `${Math.round((t - at.now) / HOUR)} h`,
    fmt: (n) => String(n),
    hoard: (t) => t.res,
    icon: "",
    now: () => at.now,
    over: () => false,
    planned: (t, n) => t.levels[n],
    rule: () => rule,
    safe: (s) => s,
    shops: () => 0,
    spend: () => ({ label: "Usarlo en una obra", site: 6 }),
    state: () => state,
    store: memory(),
    ...more,
  });
  /** What a page does each time it fills the board. */
  const look = () => {
    const card = truce.card();
    truce.saw(card.match(/data-stage="(\w+)"/)?.[1]);
    return card;
  };
  return { at, look, state, truce };
}

test("Un pueblo nuevo todavía no lo ve", () => {
  const { look, truce } = game(71);
  assert.equal(look(), "");
  assert.equal(truce.line(), "");
  assert.equal(truce.tells(), false);
});
test("A 23 horas dice cuándo termina y qué hacer, con un botón cada cosa", () => {
  const { look, truce } = game(23),
    card = look();
  assert.match(card, /Termina mañana a las 21:30\./);
  assert.match(card, /Si antes atacás a otro jugador, termina en ese momento/);
  assert.match(card, /data-town="1" data-place="5">Hacer un galpón</);
  assert.match(card, /Hay 1900 de recursos a la vista/);
  assert.match(card, /data-place="6">Usarlo en una obra</);
  assert.match(card, /data-truce="avisos"/);
  assert.equal(truce.line(), "");
  assert(truce.tells());
});
test("Cerrado queda un renglón hasta que termina, y no vuelve", () => {
  const { at, look, truce } = game(23);
  look();
  truce.close();
  assert.equal(look(), "");
  assert.match(
    truce.line(),
    /Protección hasta mañana a las 21:30\. Quedan 23 h/,
  );
  at.now += 24 * HOUR;
  assert.equal(look(), "");
  assert.equal(truce.line(), "");
});
test("Quien ya lo vio y no lo cerró tampoco recibe la versión corta", () => {
  const { at, look } = game(1);
  assert(look());
  at.now += 2 * HOUR;
  assert.equal(look(), "");
});
test("Quien entra tarde ve la versión corta una vez, si fue hace poco", () => {
  const { look, truce } = game(-3),
    card = look();
  assert.match(card, /Ya te pueden atacar/);
  assert.match(card, /Tu protección terminó hoy a las 19:30\./);
  assert.doesNotMatch(card, /Termina|Si antes/);
  assert.equal(truce.line(), "");
  assert(look(), "sigue hasta que la cierren");
  truce.close();
  assert.equal(look(), "");
  assert.equal(game(-25).look(), "");
});
test("Quien la pierde por atacar después de haberlo leído no lo lee otra vez", () => {
  const { look, state, truce } = game(20);
  look();
  truce.close();
  state.shield = NOW;
  assert.equal(look(), "");
  assert.equal(truce.line(), "");
});
test("No pide lo que ya está hecho", () => {
  const poor = town(1, "Rincón", 1, { res: [100, 100, 100, 100, 100] }),
    card = game(5, { bell: () => false, towns: [poor] }).look();
  assert.match(card, /Se termina tu protección/);
  assert.doesNotMatch(card, /<ul>|class="go"/);
});
test("Con dos pueblos es uno solo, y dice en cuál hace falta cada cosa", () => {
  const card = game(10, {
    towns: [town(1, "Rincón", 3), town(2, "La Loma", 0)],
  }).look();
  assert.equal(card.match(/<section/g).length, 1);
  assert.match(
    card,
    /data-town="2" data-place="5">Hacer un galpón en La Loma</,
  );
  assert.match(card, /1900 de recursos a la vista en La Loma/);
});
test("Ni quien tiene solo ciudades, ni con la guerra terminada, ni sin protección", () => {
  const city = town(3, "Salta", 0, { city: 9 });
  assert.equal(game(5, { towns: [city] }).look(), "");
  assert.equal(game(5, { towns: [] }).look(), "");
  assert.equal(game(5, { over: () => true }).look(), "");
  const never = game(5);
  never.state.shield = 0;
  assert.equal(never.look(), "");
});
test("Lo que está a la vista es lo que se llevaría un saqueo", () => {
  const [safe, stock] = [rule(5, 3), [1000, 1000, 1000, 100, 0]];
  assert.equal(inSight(rule, stock, 3, 0), 3 * (1000 - safe));
  // The gold of the shops is on every counter.
  const gold = Math.floor(1000 - safe * rule(306, 8));
  assert.equal(inSight(rule, stock, 3, 8), 2 * (1000 - safe) + gold);
});
test("La hora se dice como la diría alguien", () => {
  const at = (day, h, m) => new Date(2026, 11, day, h, m).getTime();
  assert.equal(moment(at(29, 23, 5), NOW), "hoy a las 23:05");
  assert.equal(moment(at(30, 1, 7), NOW), "mañana a la 1:07");
  assert.equal(moment(at(28, 23, 40), NOW), "ayer a las 23:40");
});
test("Si el navegador no recuerda, cerrarlo vale mientras dure la página", () => {
  const { look, truce } = game(5, {
    store: () => {
      throw new Error("SecurityError");
    },
  });
  assert(look());
  truce.close();
  assert.equal(look(), "");
});
test("El aviso de ataque se ofrece solo a quien no lo tiene y lo puede prender", () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, "navigator"),
    set = (permission, kept) => {
      Object.defineProperty(globalThis, "navigator", {
        configurable: true,
        value: { serviceWorker: {}, userAgent: "Android" },
      });
      globalThis.PushManager = class {};
      globalThis.Notification = { permission };
      globalThis.localStorage = { getItem: () => JSON.stringify(kept) };
    };
  const phone = phoneNotices({ accounts: { player: { user: "Ana" } } });
  set("default", null);
  assert(phone.wants("ataque"));
  set("granted", { user: "Ana", wants: { ataque: true } });
  assert(!phone.wants("ataque"));
  set("granted", { user: "Ana", wants: { ataque: false, obra: true } });
  assert(phone.wants("ataque"));
  set("granted", { user: "Otra", wants: { ataque: true } });
  assert(phone.wants("ataque"));
  set("denied", null);
  assert(!phone.wants("ataque"));
  if (had) Object.defineProperty(globalThis, "navigator", had);
  for (const name of ["PushManager", "Notification", "localStorage"])
    delete globalThis[name];
});
