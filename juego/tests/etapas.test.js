import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Stages, posts } from "../src/etapas.js";
import { Game, battleground, rulebook } from "../src/game.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
/** An army with nobody near, on the open plain. */
function field(troops = [6, 6, 4]) {
  const setup = new Array(60).fill(0);
  setup.splice(0, 13, battleground(rule, 1), 2, 1, 0, ...troops, 1, 0, 0, 1);
  const game = Game.battle(engine, setup, 0),
    { w } = game;
  for (const team of [0, 1]) game.issue(team, [8]);
  return { game, w, men: game.all(0).filter((i) => w[i] <= 4) };
}
const middle = (w, men) =>
  [2, 3].map((n) => men.reduce((sum, i) => sum + w[i + n], 0) / men.length);
function play(game, stages, seconds, each = () => {}) {
  for (let t = 0; t < seconds * 20; t++) {
    const due = stages.due(game.w);
    if (due.length) game.act(due);
    each(due);
    game.step();
  }
}
test("Las órdenes en espera se cumplen una después de la otra", () => {
  const { game, w, men } = field(),
    stages = new Stages(),
    stops = [
      [-20, 12],
      [-28, 0],
      [-20, -12],
    ],
    seen = new Set();
  for (const [x, z] of stops) assert(stages.add(men, [2, [], 0, 0, x, z], w));
  assert.equal(stages.ahead(men).length, 3);
  play(game, stages, 40, () => {
    const [x, z] = middle(w, men);
    stops.forEach(([a, b], n) => {
      if (Math.hypot(a - x, b - z) < 2.5) seen.add(n);
    });
  });
  assert.deepEqual([...seen], [0, 1, 2]);
  assert.equal(stages.lists.length, 0);
  const [x, z] = middle(w, men);
  assert(Math.hypot(x + 20, z + 12) < 1.5);
});
test("Una orden común borra las que esperaban, solo a quienes la reciben", () => {
  const { w, men } = field(),
    stages = new Stages();
  stages.add(men.slice(0, 5), [2, [], 0, 0, 0, 0], w);
  stages.add(men.slice(5), [2, [], 0, 0, 0, 0], w);
  stages.drop(men.slice(0, 6), w);
  assert.equal(stages.lists.length, 1);
  assert.equal(stages.lists[0].men.length, men.length - 6);
});
test("Lo que espera no le gana a una orden que todavía viaja al servidor", () => {
  const { game, w, men } = field(),
    stages = new Stages();
  play(game, stages, 2);
  stages.drop(men, w);
  stages.add(men, [2, [], 0, 0, -20, 0], w);
  assert.deepEqual(stages.due(w), []);
  play(game, stages, 3.5, (due) => assert.deepEqual(due, []));
});
test("Nadie va a buscar a quien ya cayó", () => {
  const { game, w, men } = field(),
    stages = new Stages(),
    foe = game.all(1).find((i) => w[i] <= 4),
    attack = [2, [], foe, 0, 0, 0];
  attack.born = w[foe + 19];
  stages.add(men, attack, w);
  stages.add(men, [2, [], 0, 0, -20, 0], w);
  w[foe + 19] = 9999;
  assert.deepEqual(stages.due(w), [[2, men, 0, 0, -20, 0]]);
});
test("Entran doce órdenes y ninguna más", () => {
  const { w, men } = field(),
    stages = new Stages();
  for (let n = 0; n < 12; n++) assert(stages.add(men, [2, [], 0, 0, n, 0], w));
  assert(!stages.add(men, [2, [], 0, 0, 0, 0], w));
});
test("La tropa marcha en filas y se ve dónde va a quedar cada uno", () => {
  const { game, w, men } = field([8, 8, 6]);
  assert.deepEqual(posts(w, men, 0), []);
  game.act([[2, men, 0, 0, -20, -8]]);
  const places = posts(w, men, 0);
  assert.equal(places.length, men.length);
  assert.equal(new Set(places.map(String)).size, men.length);
  const first = {},
    from = w[1];
  while (men.some((i) => w[i + 22]) && w[1] < 60) {
    game.step();
    for (const i of men) if (!w[i + 22]) first[i] ??= w[1] - from;
  }
  const times = Object.values(first);
  assert(Math.max(...times) - Math.min(...times) < 3);
});
test("De un rival elegido no se ve adónde va", () => {
  const { game, w } = field(),
    foes = game.all(1).filter((i) => w[i] > 1 && w[i] <= 4);
  game.issue(1, [2, foes, 0, 0, 10, 5]);
  assert(foes.every((i) => w[i + 22] === 1));
  assert.deepEqual(posts(w, foes, 0), []);
  assert.equal(posts(w, foes, 1).length, foes.length);
});
