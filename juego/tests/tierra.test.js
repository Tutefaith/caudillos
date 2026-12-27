import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { FIRST_LAND } from "../src/plano.js";
import {
  built,
  describe,
  KINDS,
  kindOf,
  nextPlace,
  odds,
  placesOf,
  richIn,
  riches,
  together,
  vacant,
} from "../src/tierra.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const MINES = [2, 2, 2, 2, 2, 3];

test("Los primeros pueblos tienen dos lugares de cada cosa", () => {
  assert.deepEqual(
    KINDS.map((_, kind) => placesOf(kind, FIRST_LAND).length),
    [2, 2, 2, 2, 2],
  );
  assert.equal(
    describe(FIRST_LAND),
    "2 chacras, 2 aserraderos, 2 minas, 2 canteras y 2 vaquerías",
  );
});
test("La tierra se cuenta con lo que más hay primero", () => {
  assert.equal(describe(MINES), "6 minas, 2 canteras, 1 chacra y 1 aserradero");
  assert.equal(kindOf(10, MINES), 2);
  assert.equal(kindOf(15, MINES), 3);
  assert.equal(kindOf(7, MINES), -1);
  assert.deepEqual(placesOf(4, MINES), []);
});
test("Todas las obras de una clase suman, y sin ninguna queda lo mínimo", () => {
  const levels = new Array(16).fill(0),
    harvest = (level) => 10 + level * 5;
  assert.equal(together(2, MINES, levels, harvest), 10);
  levels[3] = 2;
  levels[11] = 1;
  assert.deepEqual(built(2, MINES, levels), [3, 11]);
  assert.equal(together(2, MINES, levels, harvest), 35);
  assert.equal(nextPlace(2, MINES, levels), 10);
});
test("Las chances de una tierra libre suman cien y van de mayor a menor", () => {
  let seen = 0;
  for (let y = 0; y < rule(23, 1); y += 7)
    for (let x = 0; x < rule(23, 0); x += 7) {
      if (!rule(24, x, y)) continue;
      seen++;
      const all = odds(rule, x, y);
      assert.equal(
        all.reduce((n, o) => n + o.percent, 0),
        100,
      );
      for (let i = 1; i < 5; i++) assert(all[i - 1].exact >= all[i].exact);
    }
  assert(seen > 200);
});
test("Una tierra rica da casi siempre lo mismo", () => {
  const rich = riches(rule);
  assert(rich.length > 100);
  for (const [x, y, kind] of rich) {
    assert.equal(richIn(rule, x, y), kind);
    assert(rule(24, x, y));
    assert.equal(odds(rule, x, y)[0].kind, kind);
  }
});
test("Al lado de un pueblo ya no queda tierra rica para marcar", () => {
  const places = [
    [10, 10, 0],
    [12, 10, 1],
    [13, 11, 2],
  ];
  assert.deepEqual(vacant(places, [{ x: 11, y: 11 }]), [[13, 11, 2]]);
});
