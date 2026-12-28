import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const HOUR = 3_600_000;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const rule = await rules();
const CARTS = rule(21, 6);

/** Free cells next to each other. */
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
const PLACE = rule(4, 20);
assert.ok(PLACE > 12_000);
/** Nothing grows in the first one, whose store is small and overflowing. */
const town = (id, owner, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [6, 1, 1, 1, 1, id === 1 ? 0 : 20, 1, 0, 0, 6],
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: new Array(5).fill(9000),
    rest: 0,
    troops: [0, 0, 0, 0],
    x: cells[id - 1][0],
    y: cells[id - 1][1],
    ...more,
  },
];

/** The clock runs as in the real world: what has to happen is moved back. */
async function open(
  t,
  rows = [town(1, 0), town(2, 0, { res: [0, 0, 0, 0, 0] }), town(3, 1)]
) {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows,
    world: "virreinato-2",
  });
  let world = await alive();
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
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
    return ask(0, { op: "estado" });
  };
  await ask(0, { op: "estado" });
  return { ask, edit, forget: (id) => world.ask("olvidar", { id }) };
}
const WOOD = [0, 500, 0, 0, 100];
const plan = (more = {}) => ({
  every: 4,
  goods: WOOD,
  op: "programar",
  to: 2,
  town: 1,
  ...more,
});
/** Everybody on the road gets there and the next load has to leave. */
const LATER = [
  "UPDATE march SET depart=depart-90000000, arrive=depart-80000000",
  `UPDATE convoy SET at=at-${4 * HOUR}`,
];

test("Goods leave again and again until somebody says no", async (t) => {
  const { ask, edit } = await open(t);
  await ask(0, plan({ to: 3 }), "otro asentamiento");
  await ask(0, plan({ to: 1 }), "otro asentamiento");
  await ask(1, plan(), "no es tuyo");
  await ask(0, plan({ goods: [0, 0, 0, 0, 0] }), "cuánto mandar");
  await ask(0, plan({ goods: [0, CARTS, 1, 0, 0] }), `${CARTS} por viaje`);
  for (const every of [0, 5, 0.5, -1, "4", null, undefined]) {
    await ask(0, plan({ every }), "cada cuánto");
  }

  // The first one leaves at once.
  let state = await ask(0, plan());
  let [convoy] = state.convoys;
  assert.deepEqual(convoy, {
    at: convoy.at,
    every: 4,
    id: convoy.id,
    loot: WOOD,
    sent: 600,
    target: 2,
    town: 1,
    why: "",
  });
  assert.equal(state.marches.length, 1);
  assert.deepEqual(
    [state.marches[0].kind, state.marches[0].loot],
    ["comercio", WOOD]
  );
  assert.equal(convoy.at, state.marches[0].depart + 4 * HOUR);
  assert.equal(state.towns[0].res[1], 8500);
  assert.equal(state.towns[0].carts, CARTS - 600);
  assert.deepEqual((await ask(1, { op: "estado" })).convoys, []);

  // Four hours later there goes another one, and nobody is told of the first.
  const due = convoy.at - 4 * HOUR;
  state = await edit(...LATER);
  assert.equal(state.towns[0].res[1], 8000);
  assert.equal(Math.floor(state.towns[1].res[1]), 500);
  assert.equal(state.marches.length, 1);
  assert.equal(state.marches[0].depart, due);
  [convoy] = state.convoys;
  assert.equal(convoy.at, due + 4 * HOUR);
  assert.deepEqual(state.reports, []);

  // Whatever had left gets there anyway.
  await ask(1, { convoy: convoy.id, op: "suspender" }, "ya no está");
  state = await ask(0, { convoy: convoy.id, op: "suspender" });
  assert.deepEqual(state.convoys, []);
  assert.equal(state.marches.length, 1);
  await ask(0, { convoy: convoy.id, op: "suspender" }, "ya no está");
  state = await edit(LATER[0]);
  assert.equal(Math.floor(state.towns[1].res[1]), 1000);
  assert.deepEqual(state.marches, []);

  // One that somebody sends by hand is still told.
  await ask(0, { goods: WOOD, op: "enviar", to: 2, town: 1 });
  state = await edit(LATER[0]);
  assert.equal(state.reports[0].kind, "comercio");
});

test("Every day at the same time", async (t) => {
  const { ask, edit } = await open(t);
  const soon = Date.now() + 5 * HOUR;
  const daily = (first) => plan({ every: 24, first });
  await ask(0, daily(Date.now() + 25 * HOUR), "a qué hora");
  await ask(0, daily("mañana"), "a qué hora");
  let state = await ask(0, daily(soon));
  assert.deepEqual(state.marches, []);
  assert.deepEqual([state.convoys[0].at, state.convoys[0].sent], [soon, -1]);
  state = await edit(`UPDATE convoy SET at=at-${5 * HOUR}`);
  assert.equal(state.marches.length, 1);
  assert.equal(state.convoys[0].at, soon + 19 * HOUR);
  // An hour that has gone by is the one of tomorrow.
  const gone = Date.now() - HOUR;
  state = await ask(0, daily(gone));
  assert.equal(state.marches.length, 1);
  assert.equal(state.convoys[1].at, gone + 24 * HOUR);
  for (let n = 2; n < 5; n++) {
    await ask(0, daily(soon));
  }
  await ask(0, daily(soon), "5 envíos programados");
  await ask(0, plan({ to: 1, town: 2 }));
});

test("They take what there is, and what fits", async (t) => {
  const { ask, edit } = await open(t);
  const all = Math.floor(CARTS / 2);
  const half = [0, all, all, 0, 0];
  await ask(0, plan({ goods: half }));
  // The carts are still on the road.
  let state = await edit(LATER[1]);
  assert.equal(state.marches.length, 1);
  assert.equal(state.convoys[0].why, "carretas");
  assert.ok(state.convoys[0].sent <= 1);
  assert.ok(state.convoys[0].at > Date.now());
  // Now there is little left of one of them.
  state = await edit(
    ...LATER,
    "UPDATE town SET res='[9000,40,9000,9000,9000]' WHERE id=1"
  );
  const [{ sent, why }] = state.convoys;
  assert.equal(why, "galpon");
  assert.ok(sent >= all + 40 && sent < all + 100, `${sent}`);
  assert.equal(sum(state.marches[0].loot), sent);
  assert.ok(state.towns[0].res.every((n) => n >= 0));
});

test("Nobody goes hungry because of them", async (t) => {
  const { ask } = await open(t, [
    town(1, 0, {
      levels: [6, 0, 1, 1, 1, 6, 1, 0, 0, 6],
      res: [1500, 0, 5000, 0, 0],
      troops: [60, 0, 0, 0],
    }),
    town(2, 0, { res: [0, 0, 0, 0, 0] }),
  ]);
  const before = (await ask(0, { op: "estado" })).towns[0];
  assert.ok(before.rates[0] < 0);
  const state = await ask(0, plan({ goods: [1500, 0, 0, 0, 0] }));
  const kept = state.towns[0].res[0];
  assert.ok(Math.abs(kept + 12 * before.rates[0]) <= 2, `${kept}`);
  assert.equal(state.convoys[0].why, "galpon");
});

test("Nothing is sent to where it does not fit", async (t) => {
  const { ask, edit } = await open(t, [
    town(1, 0),
    town(2, 0, { res: [0, PLACE - 700, 0, 0, PLACE] }),
  ]);
  let state = await ask(0, plan());
  assert.deepEqual(state.marches[0].loot, WOOD.with(4, 0));
  assert.deepEqual(
    [state.convoys[0].sent, state.convoys[0].why],
    [500, "lleno"]
  );
  // What is on its way takes room too.
  state = await edit(LATER[1]);
  assert.equal(state.marches.length, 2);
  const { sent, why } = state.convoys[0];
  assert.ok(sent > 190 && sent <= 200, `${sent}`);
  assert.equal(why, "lleno");
  state = await edit(LATER[1]);
  assert.ok(state.convoys[0].sent <= 1);
});

test("A town that is lost takes its loads with it", async (t) => {
  const { ask, edit, forget } = await open(t);
  await ask(0, plan());
  await ask(0, plan({ to: 1, town: 2 }));
  await ask(1, { op: "estado" });
  let state = await edit(
    ...LATER,
    "UPDATE town SET owner='persona-1' WHERE id=2"
  );
  assert.deepEqual(state.convoys, []);
  assert.equal(state.towns.length, 1);
  state = await edit("UPDATE town SET owner='persona-0' WHERE id=2");
  await ask(0, plan());
  assert.equal((await forget("persona-0")).status, 200);
  assert.deepEqual((await ask(0, { op: "estado" })).convoys, []);
});
