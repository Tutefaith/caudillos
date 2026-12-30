import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { pitches, STALLS, tradeName } from "../src/negocios.js";
import { begun, claimed, coming, held, turn, worklist } from "../src/obras.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const [FARM, SAW, HOUSES] = [1, 2, 6];
const work = (what, more = {}) => ({ id: what, kind: "obra", what, ...more });
const town = (jobs, espera, res = [500, 500, 500, 500, 500]) => ({
  id: 1,
  levels: new Array(34).fill(4),
  shops: [0, 0, 0, 0],
  jobs: [{ id: 90, kind: "tropa", what: 2 }, ...jobs],
  espera,
  res,
});
const wait = (what, more) => ({ what, trade: 0, why: "", ...more });
const list = worklist({
  bring: () => "[traer]",
  each: (f) => [0, 1, 2, 3, 4].map(f),
  fmt: String,
  glimpse: () => "[ver]",
  has: (t, r) => t.res[r],
  icons: { wait: "" },
  name: (_, what) => `obra ${what}`,
  next: (t, what) => t.levels[what] + coming(t, what) + 1,
  price: () => [200, 0, 100, 0, 0],
  priceTag: (_, price) => `[${price}]`,
  room: () => 1000,
  rule,
  safe: (s) => s.replace("<", "&lt;"),
  short: () => "Te alcanza en 5 min.",
  span: () => "10 min",
  wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
});
const order = { price: [200, 0, 100, 0, 0], takes: 600, label: "Ampliar" };

test("Se empieza, se deja en espera o no entra otra", () => {
  assert.equal(turn(rule, town([]), FARM), "ya");
  assert.equal(turn(rule, town([work(SAW)]), FARM), "ya");
  assert.equal(turn(rule, town([work(FARM)]), FARM), "espera");
  const full = [work(FARM), work(SAW)];
  assert.equal(turn(rule, town(full), HOUSES), "espera");
  assert.equal(turn(rule, town(full, wait(HOUSES)), 5), "lleno");
  // One that could not begin leaves its place.
  assert.equal(
    turn(rule, town(full, wait(HOUSES, { why: "Se agotó." })), 5),
    "espera",
  );
});
test("El botón manda lo que dice, con el nivel que se ve", () => {
  const free = list.ask(town([]), FARM, order);
  assert.match(free, /data-do="build" data-level="5"/);
  assert.match(free, /data-why/);
  const later = list.ask(town([work(FARM)]), FARM, order);
  assert.match(later, /data-do="wait" data-level="6"/);
  assert.match(later, /cuando termine el nivel anterior\. Se paga recién ahí/);
  // The clock of the board must not write over it.
  assert.doesNotMatch(later, /data-why|disabled/);
  const full = town([work(FARM), work(SAW)], wait(HOUSES));
  assert.match(list.ask(full, 5, order), /disabled.*en espera: obra 6/s);
  const big = { ...order, price: [2000, 0, 0, 0, 0] };
  assert.match(
    list.ask(town([work(FARM), work(SAW)]), HOUSES, big),
    /disabled.*galpón/s,
  );
});
test("La que espera dice cuánto va a gastar y qué le falta", () => {
  const busy = town([work(FARM), work(SAW)], wait(HOUSES));
  assert.match(list.row(busy), /obra 6, nivel 5/);
  assert.match(
    list.row(busy),
    /cuando termine una de tus obras, y se paga ahí/,
  );
  assert.match(list.row(busy), /\[200,0,100,0,0\]/);
  assert.match(list.row(busy), /data-do="unwait" data-what="6"/);
  const poor = town([work(FARM)], wait(HOUSES), [50, 0, 0, 0, 0]);
  assert.match(list.panel(poor), /Falta 150 de alimento y 100 de oro/);
  assert.match(list.panel(poor), /\[ver\]\[traer\]/);
  const over = town([], wait(3, { why: "La veta <se agotó." }));
  assert.match(list.row(over), /nivel 5.*No pudo empezar\. La veta &lt;se/s);
  assert.doesNotMatch(list.panel(over), /traer/);
  assert.equal(list.row(town([])), "");
});
test("Se avisa que hay lugar para una más, y cuál empezó sola", () => {
  assert.match(list.hint(town([work(FARM), work(SAW)])), /una obra más/);
  assert.equal(list.hint(town([work(FARM)])), "");
  assert.equal(list.hint(town([work(FARM), work(SAW)], wait(HOUSES))), "");
  const before = town([work(FARM), work(SAW)], wait(HOUSES)),
    after = town([work(SAW), work(HOUSES, { sola: 1 })]);
  assert.equal(begun(before, after).what, HOUSES);
  assert.ok(!begun(before, town([work(SAW)])));
  assert.ok(!begun(after, after));
  assert.match(list.alone(after, after.jobs[2]), /ya se pagó/);
});
test("El lugar que espera ya está tomado", () => {
  const t = town([], { what: STALLS[0], trade: 1, why: "" });
  t.levels = t.levels.map((n, i) => (STALLS.includes(i) ? 0 : n));
  assert.deepEqual(claimed(t), [STALLS[0]]);
  assert.deepEqual(pitches(rule, t).taken, [STALLS[0]]);
  assert.equal(tradeName(t, STALLS[0]), "Pulpería");
  assert.equal(held(t).trade, 1);
  t.espera.why = "No.";
  assert.deepEqual(claimed(t), []);
  assert.equal(tradeName(t, STALLS[0]), "Negocio");
});
