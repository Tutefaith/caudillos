import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const HOUR = 3_600_000;
const rule = await rules();
const GAP = rule(289, 0) * HOUR;
const [HERD, BUILDER, FAMILIES, , LANCES, , LEAN] = [0, 1, 2, 3, 4, 5, 6];
const FAMILY = Array.from({ length: 10 }, (_, g) => rule(127, g)).reduce(
  (a, b) => a + b
);
const cell = (n) => {
  const free = [];
  for (let y = 60; y < 180 && free.length <= n; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        free.push([x, y]);
      }
    }
  }
  return free[n];
};
const town = (id, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [5, 3, 3, 3, 3, 4, 6, 1, 0, 4],
    name: `Pueblo ${id}`,
    owner: "persona-0",
    res: new Array(5).fill(500),
    rest: 0,
    troops: [0, 0, 0, 0],
    x: cell(id)[0],
    y: cell(id)[1],
    ...more,
  },
];
async function open(t, rows = [town(1)]) {
  const { alive, write } = await past(t, {
    factions: [2],
    rows,
    world: "virreinato-2",
  });
  let world = await alive();
  const ask = async (order, refused) => {
    const { data, status } = await world.play(0, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => [q, []]));
    world = await alive();
    return ask({ op: "estado" });
  };
  await ask({ op: "estado" });
  return { ask, edit };
}
const about = (kind) => `UPDATE asunto SET kind=${kind}`;
const near = (a, b, by = 5) => assert.ok(Math.abs(a - b) <= by, `${a} ${b}`);

test("One matter waits from the start, and three at most", async (t) => {
  const { ask, edit } = await open(t, [town(1), town(2)]);
  let { cabildo, now } = await edit(about(HERD));
  assert.deepEqual([cabildo.town, cabildo.waiting, cabildo.kind], [1, 1, HERD]);
  near(cabildo.next, now + GAP, 60_000);
  // The same one until it is answered.
  assert.equal((await ask({ op: "estado" })).cabildo.kind, HERD);
  await ask({ asunto: LEAN, fallo: 0, op: "cabildo" }, "ya se trató");
  await ask({ asunto: HERD, fallo: 2, op: "cabildo" }, "ya se trató");
  const before = await ask({ op: "estado" });
  const [{ goods }] = before.cabildo.answers;
  assert.ok(goods[4] > 100 && goods[0] === 0);
  const after = await ask({ asunto: HERD, fallo: 0, op: "cabildo" });
  near(after.towns[0].res[4] - before.towns[0].res[4], goods[4], 12);
  near(after.towns[1].res[4], before.towns[1].res[4], 1);
  assert.equal(after.cabildo.waiting, 0);
  assert.equal(after.cabildo.kind, -1);
  await ask({ asunto: HERD, fallo: 0, op: "cabildo" }, "ya se trató");

  // A week away: three wait, and answering one leaves two.
  ({ cabildo, now } = await edit(`UPDATE asunto SET at=at-${7 * 24 * HOUR}`));
  assert.equal(cabildo.waiting, 3);
  assert.notEqual(cabildo.kind, HERD);
  const next = await ask({ asunto: cabildo.kind, fallo: 1, op: "cabildo" });
  assert.equal(next.cabildo.waiting, 2);
  assert.notEqual(next.cabildo.kind, cabildo.kind);
  near(next.cabildo.next, now + GAP, 60_000);
});

test("What comes of the other answers", async (t) => {
  const { ask, edit } = await open(t);
  let state = await edit(
    `UPDATE town SET res='[${new Array(5).fill(9000)}]'`,
    "UPDATE asunto SET at=at-900000000"
  );

  await ask({ op: "construir", town: 1, what: 0 });
  state = await edit(about(BUILDER));
  const [job] = state.towns[0].jobs;
  const left = (job.done - state.now) / HOUR;
  if (left >= 1) {
    const [{ hours }] = state.cabildo.answers;
    near(hours, Math.min(left, rule(289, 4)), 0.05);
  } else {
    // Too short to be worth a matter, so there is another one.
    assert.notEqual(state.cabildo.kind, BUILDER);
  }
  state = await edit(
    `UPDATE job SET done=done+${10 * HOUR}, each=each+${10 * HOUR}`,
    about(BUILDER)
  );
  const [long] = state.towns[0].jobs;
  state = await ask({ asunto: BUILDER, fallo: 0, op: "cabildo" });
  near(long.done - state.towns[0].jobs[0].done, rule(289, 4) * HOUR, 5);

  // With room for them.
  state = await edit(
    about(FAMILIES),
    "UPDATE asunto SET at=at-900000000",
    "UPDATE town SET people=100, folk='[]'"
  );
  assert.equal(state.cabildo.kind, FAMILIES);
  const people = state.towns[0].people;
  state = await ask({ asunto: FAMILIES, fallo: 0, op: "cabildo" });
  near(state.towns[0].people, people + FAMILY, 1);

  state = await edit(
    about(LANCES),
    "UPDATE town SET levels=json_set(levels,'$[1]',9)"
  );
  const men = state.towns[0].folk[7];
  assert.equal(state.cabildo.kind, LANCES);
  state = await ask({ asunto: LANCES, fallo: 0, op: "cabildo" });
  assert.equal(state.towns[0].troops[0], rule(289, 6));
  near(state.towns[0].folk[7], men - rule(289, 6), 1);

  state = await edit(about(LEAN), "UPDATE asunto SET at=at-900000000");
  const { value } = state.respeto;
  state = await ask({ asunto: LEAN, fallo: 0, op: "cabildo" });
  near(state.respeto.value, value + rule(289, 7), 0.01);
});

test("Their goods go over the storehouse, up to twice what it holds", async (t) => {
  const { ask, edit } = await open(t);
  const cap = rule(4, 4);
  const most = rule(289, 8) * cap;
  assert.equal(most, 2 * cap);
  const having = async (each) => {
    const { cabildo, towns } = await edit(
      `UPDATE town SET at=${Date.now()}, res='[${new Array(5).fill(each)}]'`,
      `UPDATE asunto SET at=${Date.now() - 900_000_000}`,
      about(HERD)
    );
    const after = await ask({ asunto: HERD, fallo: 0, op: "cabildo" });
    return {
      came: after.towns[0].res[4] - towns[0].res[4],
      hides: after.towns[0].res[4],
      told: cabildo.answers[0],
    };
  };
  // Over the storehouse, and all of it comes in.
  const { came, told } = await having(cap);
  assert.equal(told.offered, undefined);
  assert.ok(told.goods[4] > 100);
  near(came, told.goods[4], 1);
  // Only a part of it.
  const part = await having(most - 50);
  near(part.told.goods[4], 50, 1);
  assert.equal(part.told.offered[4], told.goods[4]);
  near(part.hides, most, 1);
  // Nothing, and it was told before choosing.
  const none = await having(most);
  assert.equal(none.told.goods[4], 0);
  assert.equal(none.told.offered[4], told.goods[4]);
  near(none.came, 0, 1);
  // Nobody loses what they already had over it.
  const rich = await having(20 * cap);
  assert.equal(rich.told.goods[4], 0);
  near(rich.hides, 20 * cap, 1);
});

test("Nobody comes to a young town, nor to one founded by an expedition", async (t) => {
  const { ask, edit } = await open(t, [
    town(1, { levels: [2, 1, 1, 1, 1, 0, 0, 0, 0, 0] }),
  ]);
  assert.equal((await ask({ op: "estado" })).cabildo, undefined);
  await ask({ asunto: 0, fallo: 0, op: "cabildo" }, "Todavía no hay asuntos");
  const state = await edit(
    "UPDATE town SET levels=json_set(levels,'$[0]',6)",
    "INSERT INTO raiz (town,origin,rank,step,hungry,at) VALUES (1,9,1,99,0,0)"
  );
  assert.equal(state.cabildo, undefined);
});
