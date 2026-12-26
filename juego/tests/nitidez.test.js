import { test } from "node:test";
import assert from "node:assert/strict";
import { Sharpness } from "../src/nitidez.js";

/** Plays some seconds on a machine that takes `cost(ratio)` ms per picture. */
function play(cost, seconds, ratio = 1, most = 1, budget = 16.7) {
  const s = new Sharpness();
  let t = 1,
    changes = 0;
  while (t < seconds * 1000) {
    const gap = Math.max(16.7, cost(ratio, t));
    t += gap;
    const next = s.frame(gap, t, budget, ratio, most);
    if (next !== ratio) changes++;
    ratio = next;
  }
  return { ratio, changes };
}

test("Una máquina que alcanza no pierde nitidez, ni con tirones sueltos", () => {
  let n = 0;
  const { ratio, changes } = play(() => (n++ % 12 ? 9 : 60), 60, 1.5, 1.5);
  assert.equal(ratio, 1.5);
  assert.equal(changes, 0);
});
test("Una placa lenta baja hasta que alcanza y no oscila", () => {
  const { ratio, changes } = play((r) => 34 * r * r, 60);
  assert(ratio > 0.6 && ratio < 0.85, String(ratio));
  assert(changes < 9, String(changes));
});
test("Si lo que frena es el procesador, vuelve a la imagen nítida", () => {
  const { ratio, changes } = play(() => 40, 40);
  assert.equal(ratio, 1);
  assert(changes < 4, String(changes));
});
test("Se recupera cuando la máquina se libera", () => {
  const { ratio } = play((r, t) => (t < 15_000 ? 40 * r * r : 8), 60);
  assert.equal(ratio, 1);
});
