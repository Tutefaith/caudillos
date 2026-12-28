import assert from "node:assert/strict";
import { test } from "node:test";
import { chosen, door, MAIN, shelf } from "../src/mundos.js";

const NOW = 1_800_000_000_000;
const one = { id: MAIN, name: "Mundo 1", haste: 1, opens: 0 },
  two = { id: "doble", name: "Mundo 2", haste: 2, opens: NOW - 1 },
  soon = { ...two, opens: NOW + 1 },
  undated = { ...two, opens: null };

test("With a single open world nobody has to choose", () => {
  assert.equal(chosen([one, soon], null, NOW), one);
  assert.equal(chosen([one, undated], "doble", NOW), one);
  assert.equal(chosen([], null, NOW), null);
});
test("With two, the first time is asked and then it is remembered", () => {
  assert.equal(chosen([one, two], null, NOW), null);
  assert.equal(chosen([one, two], "doble", NOW), two);
  assert.equal(chosen([one, two], "otro", NOW), null);
});

test("Each world keeps its own page of the book, and the first one keeps the old name", () => {
  const kept = new Map(),
    store = () => ({
      getItem: (k) => kept.get(k) ?? null,
      setItem: (k, v) => kept.set(k, v),
    });
  shelf(MAIN, store).setItem("libro", "1");
  shelf("doble", store).setItem("libro", "2");
  assert.deepEqual(
    [...kept],
    [
      ["libro", "1"],
      ["libro-doble", "2"],
    ],
  );
  assert.equal(shelf("doble", store).getItem("libro"), "2");
});

test("A door tells the days people live, not those of the season", () => {
  const rule = (op, day) => (op === 73 ? 90 : 1810 * 12 + 4 + day),
    sign = { day: 4.2, online: 3, people: 1, mine: null };
  const show = (world, more = {}) =>
    door(world, { rule, shield: () => "", emblem: 0, now: NOW, ...more });
  assert.match(show(one, { sign }), /Día 5 de 90/);
  const fast = show(two, { sign });
  assert.match(fast, /Día 3 de 45/);
  assert.match(fast, /1 caudillo, 3 en línea/);
  assert.match(fast, /data-world="doble"/);
  assert.match(show(undated), /Abre pronto/);
  assert.doesNotMatch(show(soon), /<button/);
  // Open, but it did not answer: nobody can enter, and it says so.
  assert.match(show(two), /No responde/);
  assert.match(
    show(two, { sign: { ...sign, mine: 4 } }),
    /Federales del Interior/,
  );
});
