import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { EAST, FIRST_LAND, SITES } from "../src/plano.js";
import {
  built,
  describe,
  KINDS,
  kindOf,
  nextPlace,
  odds,
  outskirts,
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

test("Los primeros pueblos tienen para elegir de cada cosa", () => {
  assert.deepEqual(
    KINDS.map((_, kind) => placesOf(kind, FIRST_LAND).length),
    [4, 4, 4, 3, 3],
  );
  assert.equal(
    describe(FIRST_LAND),
    "4 chacras, 4 aserraderos, 4 minas, 3 canteras y 3 vaquerías",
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
test("Las afueras se abren con la comandancia, y nunca todas", () => {
  const levels = SITES.map(() => 0),
    at = (home, ...worked) => {
      const l = [...levels];
      l[0] = home;
      for (const n of worked) l[n] = 1;
      return outskirts(rule, l);
    };
  assert.equal(at(1).limit, 0);
  assert.equal(at(1).next, 2);
  assert(EAST.every((n) => at(1).shut(n)));
  assert.equal(at(2).limit, 1);
  assert(EAST.every((n) => !at(2).shut(n)));
  // With the one place taken, the rest closes and that one can still grow.
  assert.equal(at(3, 20).taken, 1);
  assert(!at(3, 20).shut(20) && at(3, 20).shut(21));
  assert(!at(4, 20).shut(21));
  const most = at(10, 20, 21, 22, 23, 24);
  assert(most.limit < EAST.length && most.taken === most.limit);
  assert(most.shut(25) && !most.next);
  // The first field was always open.
  assert([1, 4, 10, 15].every((n) => !at(1).shut(n)));
});
test("El próximo lugar nunca es uno que todavía no se abrió", () => {
  const levels = SITES.map(() => 0);
  levels[0] = 1;
  const { shut } = outskirts(rule, levels),
    wood = placesOf(1, FIRST_LAND);
  for (const n of wood) if (!EAST.includes(n)) levels[n] = 1;
  assert(EAST.includes(nextPlace(1, FIRST_LAND, levels)));
  assert(!EAST.includes(nextPlace(1, FIRST_LAND, levels, shut)));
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
