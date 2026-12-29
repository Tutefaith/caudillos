import assert from "node:assert/strict";
import test from "node:test";
import { PLACES } from "../../reglas/lugares.js";
import {
  INN,
  PUB,
  SALTING,
  SILVER,
  STALLS,
  TANNERY,
} from "../../reglas/negocios.js";
import { past, rules } from "./past.mjs";

const WORLD = "virreinato-2";
const rule = await rules();
const LAND = [0, 1, 2, 3, 4, 4, 1, 1, 0, 4, 0, 2, 3, 2];
const RICH = new Array(5).fill(20_000);
const [first, second, third] = STALLS;

function meadow() {
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        return [x, y];
      }
    }
  }
}
/** A town with a mercado, as if it had been going on for a while. */
async function street(t, changes = {}, haste = "60000") {
  const [x, y] = meadow();
  const { alive, write } = await past(t, {
    factions: [2],
    rows: [
      [
        "town",
        {
          at: Date.now(),
          city: 0,
          id: 1,
          levels: [4, 4, 4, 4, 4, 9, 6, 0, 0, 4],
          name: "Posta",
          owner: "persona-0",
          res: RICH.slice(0, 4),
          rest: 0,
          troops: [0, 0, 0, 0],
          x,
          y,
        },
      ],
    ],
    world: WORLD,
  });
  const before = await alive();
  await before.play(0, { op: "estado" });
  await before.close();
  const levels = PLACES.map((_, n) => [4, 4, 4, 4, 4, 9, 6, 0, 0, 4][n] ?? 0);
  levels[14] = 6;
  const all = { land: LAND, levels, res: RICH, ...changes };
  await write([
    [
      `UPDATE town SET ${Object.keys(all).map((k) => `${k}=?`)} WHERE id=1`,
      Object.values(all).map((v) => JSON.stringify(v)),
    ],
  ]);
  const world = await alive({ DOMINIOS_PRISA: haste });
  const state = async () => {
    const { data } = await world.play(0, { op: "estado" });
    return data.towns[0];
  };
  const ask = (order) => world.play(0, { town: 1, ...order });
  const idle = async () => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      const town = await state();
      if (!town.jobs.length) {
        return town;
      }
      await new Promise((done) => setTimeout(done, 50));
    }
    return assert.fail("The works never ended");
  };
  return { ask, idle, levels, state };
}

test("Shops open with the mercado, one of each trade", async (t) => {
  const { ask, idle } = await street(t);
  const open = (what, trade) => ask({ op: "construir", trade, what });
  for (const nothing of [undefined, 0, 8, -1, "1"]) {
    assert.equal((await open(first, nothing)).status, 409);
  }
  let answer = await open(first, SILVER);
  assert.ok(answer.data.error.includes("comandancia"));
  answer = await open(first, PUB);
  assert.equal(answer.status, 200, answer.data.error);
  assert.ok((await open(second, PUB)).data.error.includes("ya está"));
  assert.equal((await open(second, INN)).status, 200);
  let town = await idle();
  assert.deepEqual(town.shops, [PUB, INN, 0, 0]);
  assert.deepEqual([town.levels[first], town.levels[second]], [1, 1]);
  // A mercado of level 4 has room for two.
  answer = await open(third, SALTING);
  assert.ok(answer.data.error.includes("mercado"));
  // Growing does not ask for the trade again, nor changes it.
  assert.equal((await open(first, SALTING)).status, 200);
  town = await idle();
  assert.equal(town.levels[first], 2);
  assert.equal(town.shops[0], PUB);
});

test("A shop closes for a while, or for good", async (t) => {
  const levels = PLACES.map(() => 0);
  for (const [n, l] of [4, 4, 4, 4, 4, 9, 6, 0, 0, 4].entries()) {
    levels[n] = l;
  }
  levels[14] = 6;
  levels[first] = 5;
  levels[second] = 3;
  const { ask, state } = await street(
    t,
    { levels, shops: [TANNERY, -PUB, 0, 0] },
    "1"
  );
  const all = await state();
  const keep = (what, que) => ask({ op: "negocio", que, what });
  assert.equal((await keep(first, "cerrar")).status, 200);
  const shut = await state();
  assert.equal(shut.shops[0], -TANNERY);
  // The hides that it bought stay, and its gold does not come.
  assert.ok(shut.rates[4] > all.rates[4] && shut.rates[2] < all.rates[2]);
  assert.equal((await keep(first, "abrir")).status, 200);
  assert.ok(Math.abs((await state()).rates[4] - all.rates[4]) < 1);
  assert.equal((await keep(third, "abrir")).status, 409);
  assert.equal((await keep(first, "vender")).status, 409);
  assert.equal((await keep(5, "dejar")).status, 409);
  assert.equal((await keep(first, "dejar")).status, 200);
  const left = await state();
  assert.equal(left.levels[first], 0);
  assert.deepEqual(left.shops, [0, -PUB, 0, 0]);
});
