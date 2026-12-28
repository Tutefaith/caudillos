import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const HOUR = 3_600_000;
const PLENTY = [9000, 9000, 9000, 9000, 9000];
const NOBODY = [0, 0, 0, 0, 0];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1, `${a} ${b}`);
const rule = await rules();

/** Free cells next to each other, so that they live under the same sky. */
function* clearings() {
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        yield [x, y];
      }
    }
  }
}
const cells = [...clearings()];
/** Three works of food, and one of each of the others. */
const LEVELS = [5, 3, 2, 2, 1, 6, 4, 6, 0, 5];
const ROOM = rule(82, 4, 5, 8);
const row = (id, owner, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: PLENTY,
    rest: 0,
    troops: [10, 4, 2, 1],
    x: cells[id - 1][0],
    y: cells[id - 1][1],
    ...more,
  },
];
const cityRow = (id, city, more = {}) =>
  row(id, 0, {
    city,
    levels: [4, 1, 1, 1, 1, 3, 4, 2, 0, 1],
    owner: null,
    troops: [5, 0, 0, 0],
    x: rule(22, city, 0),
    y: rule(22, city, 1),
    ...more,
  });

async function open(t, rows, haste = 1, factions = [2, 3]) {
  const world = await past(t, { factions, rows, world: "virreinato-2" });
  const bindings = { DOMINIOS_PRISA: String(haste) };
  let now = await world.alive(bindings);
  /** Changes what is on the disk, once the world has caught up. */
  const edit = async (...queries) => {
    await now.close();
    await world.write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    now = await world.alive(bindings);
  };
  const ask = async (order, refused, n = 0) => {
    const { data, status } = await now.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const look = (n) => ask({ op: "estado" }, undefined, n);
  const wait = async (what) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await look();
      if (what(state)) {
        return state;
      }
      await sleep(40);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  const dump = async () => (await now.ask("respaldo")).data.tables;
  await look();
  return { ask, dump, edit, look, wait };
}
/** The rows of a table of a backup, with the names of their columns. */
const read = (table) =>
  Array.isArray(table)
    ? table
    : table.rows.map((r) =>
        Object.fromEntries(table.columns.map((c, n) => [c, r[n]]))
      );

test("Whoever was here before fills with people and loses nothing", async (t) => {
  const start = Date.now();
  const { edit, look } = await open(t, [
    row(1, 0, { at: start - 2 * HOUR, res: [500, 500, 500, 500, 500] }),
    // As many soldiers as its houses had room for, and more.
    row(2, 0, { troops: [80, 50, 20, 0] }),
    cityRow(3, 5),
    cityRow(4, 3, { owner: "persona-1" }),
  ]);
  const { towns } = await look();
  const [home, camp] = towns;
  assert.deepEqual(home.troops, [10, 4, 2, 1]);
  assert.deepEqual(camp.troops, [80, 50, 20, 0]);
  assert.equal(home.room, ROOM);
  assert.equal(home.people, ROOM - 17);
  // Nobody is thrown out, and there are always enough for the works.
  assert.equal(camp.people, Math.max(ROOM - 150, rule(84, 8), rule(120, 1)));
  for (const town of towns) {
    assert.deepEqual(town.hands, NOBODY);
    assert.ok(town.calm >= start + rule(123) * HOUR);
    // Every work gives what it gave. Only what is eaten and paid is new.
    const { gives, mouths, people, rates, troops } = town;
    assert.equal(mouths, sum(troops));
    const eaten = sum(troops.map((n, i) => n * rule(7, i + 2)));
    const paid = sum(troops.map((n, i) => n * rule(87, i + 2)));
    assert.equal(rates[0], gives[0] - eaten - people * rule(88));
    assert.equal(rates[2], gives[2] - paid);
    assert.deepEqual(
      [rates[1], ...rates.slice(3)],
      [gives[1], ...gives.slice(3)]
    );
  }
  // What it gave while there were no wages is put away as it was.
  const gold = home.res[2] - 500;
  assert.ok(gold >= 2 * home.gives[2] - 1, `${gold}`);
  const [taken] = (await look(1)).towns;
  assert.equal(taken.people, taken.room - 5);

  // It happens only once.
  await edit("UPDATE town SET people=33, calm=5 WHERE id=1");
  const [again] = (await look()).towns;
  assert.deepEqual([again.people, again.calm], [33, 5]);
});

test("Soldiers come from the people, and go back to them", async (t) => {
  const { ask, edit, look } = await open(t, [
    row(1, 0, { troops: [0, 0, 0, 0] }),
    row(2, 0, { troops: [0, 0, 0, 0] }),
  ]);
  await edit("UPDATE town SET people=25 WHERE id=1");
  const train = (count, refused, what = 2) =>
    ask({ count, op: "entrenar", town: 1, what }, refused);
  await train(21, "podés reclutar 20");
  let [town] = (await train(8)).towns;
  assert.deepEqual([town.people, town.mouths], [17, 8]);
  // A cart takes the families that will live in the new town.
  [town] = (await train(1, undefined, 5)).towns;
  assert.deepEqual([town.people, town.mouths], [12, 9]);
  await train(2, "5 aldeanos", 5);
  await train(8, "podés reclutar 7");
  [town] = (await train(7)).towns;
  assert.equal(town.people, 5);
  await train(1, "podés reclutar 0");

  // Sending them away does not make room for more: they came from somewhere.
  await edit("DELETE FROM job", "UPDATE town SET troops='[10,5,3,1]'");
  const go = (troops, refused) =>
    ask({ op: "licenciar", town: 1, troops }, refused);
  await go([0, 0, 0], "a quiénes");
  await go([11, 0, 0], "tantas tropas");
  await go([-1, 2, 0], "a quiénes");
  await go([1, 0, 0, 1], "a quiénes");
  [town] = (await go([4, 5, 1])).towns;
  assert.deepEqual([town.people, ...town.troops], [15, 6, 0, 2, 1]);
  const [, other] = (await look()).towns;
  await ask(
    {
      hero: false,
      kind: "refuerzo",
      op: "marchar",
      town: 1,
      troops: [6, 0, 2],
      x: other.x,
      y: other.y,
    },
    undefined
  );
  [town] = (await look()).towns;
  assert.deepEqual([town.people, town.mouths], [15, 9]);
  await train(11, "podés reclutar 10");
});

test("Hired hands get more out of a work while they are paid", async (t) => {
  const { ask, edit } = await open(t, [
    row(1, 0, {
      levels: [5, 3, 0, 2, 1, 6, 4, 6, 0, 5],
      troops: NOBODY.slice(1),
    }),
  ]);
  const hire = (good, count, refused) =>
    ask({ count, good, op: "conchabar", town: 1 }, refused);
  await hire(0, 7, "para 6 conchabados");
  await hire(1, 1, "hace falta una obra");
  await hire(5, 1, "a cuántos");
  await hire(0, -1, "a cuántos");
  let [town] = (await hire(0, 6)).towns;
  assert.deepEqual(town.hands, [6, 0, 0, 0, 0]);
  const food = town.people * rule(88);
  near(town.rates[0], town.gives[0] * 1.5 - food);
  assert.equal(town.rates[2], town.gives[2] - 6 * rule(87, 1));
  [town] = (await hire(0, 3)).towns;
  near(town.rates[0], town.gives[0] * 1.25 - food);
  // Without spare hands nobody can be hired, and nobody is paid.
  await edit("UPDATE town SET people=12, hands='[6,0,0,0,0]'");
  [town] = (await ask({ op: "estado" })).towns;
  assert.equal(town.rates[0], town.gives[0] - 12 * rule(88));
  assert.equal(town.rates[2], town.gives[2]);
  // And without those a work needs, everything gives less.
  await edit("UPDATE town SET people=6");
  [town] = (await ask({ op: "estado" })).towns;
  near(town.rates[2], town.gives[2] * rule(85, 6, 12));
  assert.ok(town.rates[2] < town.gives[2]);
});

test("An army that cannot be paid goes home, and it is told once", async (t) => {
  // An hour of this world is three seconds, and a report counts for a day.
  const HASTE = 1200;
  const BEAT = HOUR / HASTE;
  const { dump, edit, look } = await open(
    t,
    [row(1, 0, { troops: [80, 60, 60, 1] }), row(2, 0)],
    HASTE
  );
  const armed = ({ towns: [{ troops }] }) => sum(troops.slice(0, 3));
  // In the days of grace everybody stays, even with an empty chest.
  await edit(
    `UPDATE town SET res='[0,0,0,0,0]', at=${Date.now() - 5 * BEAT} WHERE id=1`
  );
  assert.deepEqual((await look()).towns[0].troops, [80, 60, 60, 1]);
  await edit(
    `UPDATE town SET calm=0, res='[0,0,0,0,0]', at=${Date.now() - 2 * BEAT}`
  );
  const some = armed(await look());
  assert.ok(some > 150 && some < 200, `${some}`);
  await edit(`UPDATE town SET at=${Date.now() - 100 * BEAT} WHERE id=1`);
  const state = await look();
  const [town, calm] = state.towns;
  const left = armed(state);
  assert.ok(left > 0 && left < some, `${left}`);
  // The carts are of those who are leaving to settle somewhere else.
  assert.equal(town.troops[3], 1);
  assert.deepEqual(calm.troops, [10, 4, 2, 1]);
  const told = read((await dump()).report).map(({ data }) =>
    typeof data === "string" ? JSON.parse(data) : data
  );
  assert.equal(told.length, 1);
  assert.deepEqual([told[0].kind, told[0].place], ["partida", "Pueblo 1"]);
  assert.equal(sum(told[0].gone.slice(0, 3)), 200 - left);
  assert.equal(state.reports[0].kind, "partida");
  // There is no longer a way of feeding an army with nothing.
  assert.ok(town.rates[0] >= 0 && town.rates[2] >= 0);
});

test("Newcomers keep their people while they are protected", async (t) => {
  const { edit, look } = await open(
    t,
    [row(1, 0, { troops: [80, 60, 60, 0] })],
    36_000
  );
  await edit(
    `UPDATE player SET shield=${Date.now() + HOUR}`,
    `UPDATE town SET calm=0, res='[0,0,0,0,0]', at=${Date.now()}`
  );
  await sleep(300);
  assert.deepEqual((await look()).towns[0].troops, [80, 60, 60, 0]);
});

test("It does not matter how many times somebody looks", async (t) => {
  const HASTE = 100_000;
  const same = { troops: [60, 50, 40, 0] };
  const { ask, edit } = await open(
    t,
    [row(1, 0, same), row(2, 0, same)],
    HASTE
  );
  await edit(
    `UPDATE town SET calm=0, people=20, hands='[6,0,4,0,0]', res='[900,900,900,900,900]', at=${Date.now()}`
  );
  // Ten days: one of them is touched all the time and the other never.
  let state;
  for (const end = Date.now() + (240 * HOUR) / HASTE; Date.now() < end; ) {
    state = await ask({ count: 6, good: 0, op: "conchabar", town: 1 });
  }
  const [busy, quiet] = state.towns;
  assert.deepEqual(busy.gives, quiet.gives);
  assert.ok(sum(quiet.troops) < 150);
  assert.ok(Math.abs(sum(busy.troops) - sum(quiet.troops)) <= 2);
  assert.ok(Math.abs(busy.people - quiet.people) <= 2);
  for (const [r, n] of busy.res.entries()) {
    assert.ok(Math.abs(n - quiet.res[r]) <= 0.02 * quiet.res[r] + 20);
  }
});

test("A city that falls has half its people and hires nobody", async (t) => {
  const { ask, edit, wait } = await open(
    t,
    [row(1, 0, { troops: [0, 0, 90, 0] }), cityRow(2, 5)],
    3000
  );
  const [x, y] = [rule(22, 5, 0), rule(22, 5, 1)];
  await edit(
    "UPDATE town SET troops='[1,0,0,0]', people=70, hands='[1,1,1,1,0]' WHERE id=2"
  );
  await ask({
    hero: false,
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [0, 0, 90],
    x,
    y,
  });
  const { towns } = await wait((s) => s.towns.length === 2);
  const city = towns.find((c) => c.city);
  assert.deepEqual(city.hands, NOBODY);
  assert.ok(city.people >= Math.floor(city.room / 2));
  assert.ok(city.people < 70, `${city.people}`);
});
