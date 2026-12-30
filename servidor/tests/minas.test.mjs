import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const NEW = "virreinato-2";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const rule = await rules();
const [GOLD, STONE] = [2, 3];
/** Places of the first town: a mine and a quarry that every one has, and the
 * two lots to the west where there is another of each. */
const [MINE, QUARRY, SECOND, THIRD] = [3, 4, 12, 13];
const MARKET = 9;
const near = (a, b, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} ${b}`);

/** A place to live, in the plains or in the middle of the sierra. */
function clearing(wanted) {
  for (let y = 20; y < rule(23, 1) - 20; y++) {
    for (let x = 20; x < rule(23, 0) - 20; x++) {
      if (rule(24, x, y) && wanted(rule(397, x, y, -1))) {
        return [x, y];
      }
    }
  }
  return assert.fail("No such place");
}
const pampa = clearing((days) => days === 70);
const sierra = clearing((days) => days >= 139);

const LEVELS = [5, 4, 4, 5, 4, 6, 6, 1, 0, 5];
const row = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: [3000, 3000, 3000, 3000, 1000],
    rest: 0,
    troops: [5, 0, 0, 0],
    x,
    y,
    ...more,
  },
];
async function open(t, rows) {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows,
    warned: true,
    world: NEW,
  });
  let world = await alive({});
  const ask = async (order = { op: "estado" }, refused = undefined, n = 0) => {
    // As a page that knows that mines end.
    const { data, status } = await world.play(n, { minas: true, ...order });
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => [q, []]));
    world = await alive({});
  };
  const first = await ask();
  return { ask, edit, first };
}
const told = ({ reports }, stage) =>
  reports.filter((r) => r.kind === "mina" && r.stage === stage);
/** Leaves the veins of the first town with so many days of work each. */
const leave = (days, [x, y], back = 0) => {
  const dug = Object.fromEntries(
    Object.entries(days).map(([n, left]) => [
      n,
      [rule(397, x, y, Number(n)) - left, 0],
    ])
  );
  return `UPDATE town SET dug='${JSON.stringify(dug)}', at=${Math.round(Date.now() - back)} WHERE id=1`;
};

test("In a world from before every mine is whole, and its owner is told", async (t) => {
  // Nobody had looked at this town for forty days.
  const { ask, first } = await open(t, [
    row(1, 0, pampa, { at: Date.now() - 40 * DAY }),
    row(2, 1, sierra),
  ]);
  assert.equal(told(first, 0).length, 1);
  assert.equal(first.reports.filter((r) => r.kind === "mina").length, 1);
  const { minas } = first.towns[0];
  assert.deepEqual(Object.keys(minas).map(Number), [MINE, QUARRY]);
  for (const [n, level] of [
    [MINE, 5],
    [QUARRY, 4],
  ]) {
    const days = rule(397, ...pampa, n) / rule(398, level);
    near(minas[n], Date.now() + days * DAY, 60_000);
  }
  // It lasts about twice as long in the sierra, and nobody is told twice.
  const other = await ask(undefined, undefined, 1);
  assert.ok(
    other.towns[0].minas[MINE] - Date.now() > 1.6 * (minas[MINE] - Date.now())
  );
  assert.equal(told(await ask(), 0).length, 1);
  // A page from before has no words for it: it waits until they load again,
  // and reading the rest does not count as having read this one.
  const old = await ask({ minas: undefined, op: "leer" });
  assert.equal(told(old, 0).length, 0);
  assert.equal(told(await ask(), 0)[0].seen, 0);
  assert.equal(told(await ask({ op: "leer" }), 0)[0].seen, 1);
});

test("A mine ends at its hour, however long nobody looks", async (t) => {
  const { ask, edit } = await open(t, [row(1, 0, pampa)]);
  // It had half a day left, and a whole one went by. The quarry goes on.
  const half = 0.5 * rule(398, 5);
  await edit(
    leave({ [MINE]: half, [QUARRY]: 30 }, pampa, DAY),
    "UPDATE town SET res='[3000,3000,1000,3000,1000]'"
  );
  const state = await ask();
  const [town] = state.towns;
  assert.equal(town.minas[MINE], 0);
  assert.ok(town.minas[QUARRY] > Date.now());
  assert.equal(town.gives[GOLD], 0);
  assert.ok(town.gives[STONE] > 100);
  const [news] = told(state, 3);
  assert.deepEqual(news.places, [MINE]);
  // Half a day of gold came in, and not a whole one. It all fits.
  assert.ok(town.res[GOLD] < rule(4, 6));
  const wages = town.rates[GOLD];
  const dug = town.res[GOLD] - 1000 - wages * 24;
  near(dug / (rule(3, GOLD, 5, 2, 1, 0) * 12), 1, 0.15);
  // It is told once, also if they do something.
  await ask({ amount: 100, give: 1, op: "cambiar", take: GOLD, town: 1 });
  const later = await ask();
  assert.equal(told(later, 3).length, 1);
  assert.equal(told(later, 1).length + told(later, 2).length, 0);
  // There is nothing to hire anybody for, nor to make bigger.
  await ask({ count: 1, good: GOLD, op: "conchabar", town: 1 }, "Primero");
  await ask({ op: "construir", town: 1, what: MINE }, "se agotó");
  await ask({ op: "construir", town: 1, what: MARKET });
});

test("There is time to get ready, and no work is begun in vain", async (t) => {
  const { ask, edit } = await open(t, [row(1, 0, pampa)]);
  const quarter = rule(397, ...pampa, MINE) * 0.24;
  await edit(leave({ [MINE]: quarter, [QUARRY]: 2 * rule(398, 4) }, pampa));
  const state = await ask();
  assert.deepEqual(told(state, 1)[0].places, [MINE]);
  assert.deepEqual(told(state, 2)[0].places, [QUARRY]);
  assert.ok(told(state, 1)[0].ends[0] > Date.now() + 5 * DAY);
  assert.equal((await ask()).reports.length, state.reports.length);
  // A better mine gets the rest out sooner.
  await edit("UPDATE town SET levels='[5,4,4,6,4,6,6,1,0,5]'");
  const sooner = (await ask()).towns[0].minas[MINE];
  assert.ok(sooner < state.towns[0].minas[MINE] - DAY / 4);
  // What would end before the work does is not begun.
  await edit(leave({ [QUARRY]: 0.001 }, pampa));
  await ask({ op: "construir", town: 1, what: QUARRY }, "antes de terminar");
});

test("A town with nothing left still pays its people and builds", async (t) => {
  const { ask, edit } = await open(t, [row(1, 0, pampa)]);
  await edit(
    leave({ [MINE]: 0, [QUARRY]: 0, [SECOND]: 0, [THIRD]: 0 }, pampa),
    "UPDATE town SET res='[6000,6000,0,0,2000]'"
  );
  const [town] = (await ask()).towns;
  assert.deepEqual([town.gives[GOLD], town.gives[STONE]], [0, 0]);
  await ask({ amount: 3000, give: 1, op: "cambiar", take: STONE, town: 1 });
  await ask({ amount: 3000, give: 0, op: "cambiar", take: GOLD, town: 1 });
  await ask({ op: "construir", town: 1, what: 1 });
});
