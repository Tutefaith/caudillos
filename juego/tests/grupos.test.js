import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game } from "../src/game.js";
import { Groups, digit } from "../src/grupos.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
/** What a tab remembers while it is open. */
function memory() {
  const kept = new Map();
  return () => ({
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => kept.set(k, v),
  });
}

test("Un recluta que ocupa el lugar de un caído no hereda su grupo", () => {
  const game = new Game(engine),
    { w } = game,
    men = game.all(0).filter((i) => w[i] > 1 && w[i] <= 4),
    groups = new Groups();
  groups.keep(1, men, w);
  assert.deepEqual(groups.call(1, w), men);
  const [fallen] = men;
  w[fallen + 4] = 0;
  game.step();
  assert.equal(w[fallen], 0);
  assert.deepEqual(groups.call(1, w), men.slice(1));
  assert.equal(game.cmd(0, 3, 0, -20, 20), fallen);
  assert.deepEqual(groups.call(1, w), men.slice(1));
});
test("La fila muestra el tipo principal, cuántos quedan y el primer número libre", () => {
  const w = new Float64Array(400);
  [2, 3, 3, 4, 1].forEach((k, n) => {
    w[32 + 24 * n] = k;
    w[32 + 24 * n + 19] = n + 1;
  });
  const groups = new Groups();
  assert.equal(groups.free(w), 1);
  groups.keep(1, [32, 56, 80], w);
  groups.keep(3, [104], w);
  assert.equal(groups.free(w), 2);
  assert.deepEqual(groups.all(w), [
    { n: 1, ids: [32, 56, 80], kind: 3 },
    { n: 3, ids: [104], kind: 4 },
  ]);
  // One with nobody left gives its number back.
  w[104] = 0;
  assert.deepEqual(
    groups.all(w).map((g) => g.n),
    [1],
  );
  for (let n = 1; n <= 9; n++) groups.keep(n, [32], w);
  assert.equal(groups.free(w), 0);
});
test("Los grupos vuelven al reconectarse a la misma batalla y a ninguna otra", () => {
  const store = memory(),
    w = new Float64Array(400);
  w[32] = 2;
  w[51] = 7;
  new Groups("una", store).keep(4, [32], w);
  assert.deepEqual(new Groups("una", store).call(4, w), [32]);
  assert.deepEqual(new Groups("otra", store).call(4, w), []);
  assert.deepEqual(new Groups("", store).call(4, w), []);
  // Without a memory they still work.
  const closed = () => {
    throw new Error("SecurityError");
  };
  const groups = new Groups("una", closed);
  groups.keep(1, [32], w);
  assert.deepEqual(groups.call(1, w), [32]);
});
test("El número de la tecla no depende de Mayús ni del teclado", () => {
  assert.equal(digit({ code: "Digit3", key: "·" }), 3);
  assert.equal(digit({ code: "Numpad9", key: "9" }), 9);
  for (const code of ["Digit0", "KeyA", "Digit12", undefined])
    assert.equal(digit({ code }), 0);
});
