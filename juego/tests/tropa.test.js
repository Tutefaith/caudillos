import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { coming, errand, strain } from "../src/tropa.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const town = (id, troops, more = {}) => ({
  id,
  x: id,
  y: 0,
  troops,
  levels: [1, 0, 0, 0, 0, 0, 0],
  mouths: troops.reduce((a, b) => a + b, 0),
  people: 10,
  room: 30,
  rates: [100, 0, 100, 0, 0],
  ...more,
});
const march = (more = {}) => ({
  kind: "refuerzo",
  x: 1,
  y: 0,
  origin: 2,
  troops: [3, 0, 0, 0],
  hero: 0,
  arrive: 10,
  ...more,
});

test("Se manda desde el pueblo que estás viendo y se trae hacia él", () => {
  const towns = [
    town(1, [4, 0, 0, 0]),
    town(2, [0, 0, 0, 1]),
    town(3, [0, 2, 0, 0]),
  ];
  const ends = (...a) => {
    const { from, to } = errand(towns, towns[0], ...a);
    return [from.id, to.id];
  };
  assert.deepEqual(ends("mandar"), [1, 2]);
  assert.deepEqual(ends("mandar", 3), [1, 3]);
  // The first one with soldiers. A cart of settlers is not one.
  assert.deepEqual(ends("traer"), [3, 1]);
  assert.deepEqual(ends("traer", 2), [2, 1]);
  // Never from a town to itself, nor to one that is not there any more.
  assert.deepEqual(ends("mandar", 1), [1, 2]);
  assert.deepEqual(ends("mandar", 9), [1, 2]);
  assert.equal(errand(towns, towns[0], undefined), null);
  assert.equal(errand([towns[0]], towns[0], "mandar"), null);
});
test("Se ve la tropa que viene a cada pueblo, y sólo la tropa", () => {
  const marches = [
    march({ id: 1, arrive: 30 }),
    march({ id: 2, kind: "vuelta", arrive: 20 }),
    march({ id: 3, kind: "comercio", troops: [0, 0, 0, 0] }),
    march({ id: 4, kind: "ataque" }),
    march({ id: 5, x: 2 }),
    march({ id: 6, troops: [0, 0, 0, 0], hero: 1, arrive: 25 }),
  ];
  assert.deepEqual(
    coming(marches, town(1, [])).map((m) => m.id),
    [2, 6, 1],
  );
});
test("Avisa si allá no hay lugar o no alcanza la comida", () => {
  // Ten villagers and fifteen lancers leave room for five more.
  const to = town(1, [15, 0, 0, 0]);
  const ask = (troops, marches = [], more = {}) =>
    strain({ rule, to: { ...to, ...more }, troops, marches });
  assert.deepEqual(ask([5, 0, 0]), {
    broke: false,
    crowded: false,
    hungry: false,
    places: 5,
  });
  assert.equal(ask([6, 0, 0]).crowded, true);
  // Those already on their way take their place, unless it was theirs.
  assert.equal(ask([3, 0, 0], [march()]).places, 2);
  assert.equal(ask([3, 0, 0], [march()]).crowded, true);
  assert.equal(ask([3, 0, 0], [march({ origin: 1 })]).places, 5);
  const rates = [rule(7, 2) * 3, 0, 100, 0, 0];
  assert.equal(ask([3, 0, 0], [], { rates }).hungry, false);
  assert.equal(ask([4, 0, 0], [], { rates }).hungry, true);
  assert.equal(ask([1, 0, 0], [march()], { rates }).hungry, true);
  // They have to be paid there too.
  const poor = [100, 0, rule(87, 2) * 3, 0, 0];
  assert.equal(ask([3, 0, 0], [], { rates: poor }).broke, false);
  assert.equal(ask([4, 0, 0], [], { rates: poor }).broke, true);
  assert.equal(ask([0, 0, 2], [], { rates: poor }).broke, true);
  // A caudillo alone neither eats nor needs a house.
  assert.equal(ask([0, 0, 0], [], { rates: [-9, 0, 0, 0, 0] }).hungry, false);
});
