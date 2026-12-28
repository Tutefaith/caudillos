import assert from "node:assert/strict";
import test from "node:test";
import { past, rules, seat } from "./past.mjs";
import { site } from "./site.mjs";

const NEW = "virreinato-2";
const OLD = "virreinato-1";
const FIRST = [0, 1, 2, 3, 4, 4];
const BARE = [0, 0, 0, 0, 0, 0];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const cityLand = (city) => BARE.map((_, n) => rule(46, city, n));
const town = (id, x, y, more = {}) => ({
  at: Date.now(),
  city: 0,
  id,
  levels: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
  name: `Posta ${id}`,
  owner: "persona-0",
  res: [5000, 5000, 5000, 5000],
  rest: 0,
  troops: [0, 0, 0, 0],
  x,
  y,
  ...more,
});

/** Free cells with room around them, far from each other. */
function* clearings() {
  for (let y = 60; y < 180; y += 4) {
    for (let x = 40; x < 100; x += 4) {
      if (rule(24, x, y)) {
        yield [x, y];
      }
    }
  }
}

const cityRow = (id, city, more = {}) =>
  town(id, rule(22, city, 0), rule(22, city, 1), {
    city,
    levels: [4, 1, 1, 1, 1, 3, 4, 2, 0, 1],
    name: `Ciudad ${city}`,
    owner: null,
    res: [600, 600, 600, 600],
    ...more,
  });
const old = () => {
  const [[x, y]] = clearings();
  return [
    ["town", town(1, x, y)],
    ["town", cityRow(2, 5)],
    ["town", cityRow(3, 3, { owner: "persona-0" })],
    [
      "march",
      {
        arrive: Date.now() + 3_600_000,
        depart: Date.now(),
        fx: x,
        fy: y,
        hero: 0,
        kind: "comercio",
        loot: [10, 20, 30, 40],
        name: "",
        origin: 1,
        owner: "persona-0",
        play: 0,
        troops: [0, 0, 0, 0],
        x: rule(22, 3, 0),
        y: rule(22, 3, 1),
      },
    ],
  ];
};
const read = (rows) =>
  rows.map((r) =>
    Object.fromEntries(
      Object.entries(r).map(([k, v]) => [
        k,
        ["land", "levels", "loot", "res"].includes(k) ? JSON.parse(v) : v,
      ])
    )
  );

function caughtUp(tables) {
  const [mine, free, held] = read(tables.town);
  // What they gave until they caught up is already in their stores.
  for (const { res } of [mine, held]) {
    for (const [r, n] of res.entries()) {
      assert.ok(n - Math.floor(n) < 0.5);
      res[r] = Math.floor(n);
    }
  }
  assert.deepEqual(mine.land, FIRST);
  assert.deepEqual(mine.levels, [1, 1, ...new Array(15).fill(0)]);
  assert.deepEqual(mine.res, [5000, 5000, 5000, 5000, 600]);
  assert.deepEqual(free.land, cityLand(5));
  assert.equal(free.levels.length, 17);
  assert.deepEqual(free.res, [600, 600, 600, 600, 600 * rule(28, 5)]);
  assert.deepEqual(held.land, cityLand(3));
  assert.deepEqual(held.res, [600, 600, 600, 600, 600]);
  assert.deepEqual(read(tables.march)[0].loot, [10, 20, 30, 40, 0]);
}

test("A world from before the hides catches up once", async (t) => {
  const { alive } = await past(t, { factions: [2], rows: old(), world: NEW });
  const first = await alive();
  const { data } = await first.ask("respaldo");
  caughtUp(data.tables);
  assert.equal(data.tables.town.length, 36 + 1, "the other cities are founded");
  await first.close();

  // Waking up again changes nothing.
  const second = await alive();
  assert.deepEqual((await second.ask("respaldo")).data.tables, data.tables);
  const { data: state, status } = await second.play(0, { op: "estado" });
  assert.equal(status, 200, state.error);
  assert.deepEqual(state.towns[0].land, FIRST);
  assert.equal(state.towns[0].rates.length, 5);
  assert.equal(state.towns[0].rates[4], rule(3, 4, 0, 2, 1, 0));
  await second.close();
});

test("A world that moves arrives with its land", async (t) => {
  const { alive } = await past(t, {
    factions: [2],
    moved: false,
    rows: old(),
    world: OLD,
  });
  const { ask, play } = await alive();
  const { data, status } = await play(0, { op: "estado" }, NEW);
  assert.equal(status, 200, data.error);
  assert.deepEqual(data.towns[0].land, FIRST);
  const there = await ask("respaldo", {}, NEW);
  caughtUp(there.data.tables);
});

test("Everybody starts with the same land", async (t) => {
  const { mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const worlds = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const world = worlds.get(worlds.idFromName("prueba"));
  for (let n = 0; n < 5; n++) {
    const res = await world.fetch("https://mundo/orden", {
      body: JSON.stringify({
        order: { name: "Posta", op: "fundacion", province: 1 + 4 * n },
        seat: seat(n),
      }),
      method: "POST",
    });
    const { towns } = await res.json();
    assert.deepEqual(towns[0].land, FIRST);
    assert.deepEqual(towns[0].levels, [1, 1, ...new Array(15).fill(0)]);
    assert.equal(Math.floor(towns[0].res[4]), 200);
    assert.equal(towns[0].carts, 0);
  }
});

test("Other towns get what the place gives, and work it", async (t) => {
  const [from, to] = clearings();
  const { alive } = await past(t, {
    factions: [2],
    rows: [
      [
        "town",
        town(1, ...from, {
          levels: [5, 3, 0, 0, 0, 10, 0, 0, 0, 0],
          res: new Array(4).fill(90_000),
          troops: [0, 0, 0, 1],
        }),
      ],
    ],
    world: NEW,
  });
  const { play } = await alive({ DOMINIOS_PRISA: "60000" });
  const ask = async (order) => {
    const { data, status } = await play(0, order);
    assert.equal(status, 200, `${JSON.stringify(order)} ${data.error}`);
    return data;
  };
  const wait = async (what) => {
    for (const end = Date.now() + 20_000; Date.now() < end; ) {
      const state = await ask({ op: "estado" });
      if (what(state)) {
        return state;
      }
      await sleep(50);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  await ask({
    kind: "fundar",
    name: "Pago Nuevo",
    op: "marchar",
    town: 1,
    x: to[0],
    y: to[1],
  });
  let state = await wait((s) => s.towns.length === 2);
  const [home, fresh] = state.towns;
  assert.equal(fresh.land.length, 6);
  for (const kind of fresh.land) {
    assert.ok(Number.isInteger(kind) && kind >= 0 && kind <= 4);
    assert.ok(rule(43, ...to, kind) > 0, `${kind} is possible there`);
  }
  const [told] = state.reports;
  assert.equal(told.kind, "fundar");
  assert.deepEqual(told.land, fresh.land);
  assert.deepEqual(fresh.levels, [1, 1, ...new Array(15).fill(0)]);

  // A second farm adds to the first one, and the hides also give meat.
  assert.deepEqual(home.land, FIRST);
  const yields = (r, ...levels) =>
    levels.reduce((n, level) => n + rule(3, r, level, 2, 1, 0), 0);
  const bread = rule(88) * home.people;
  // Their food goes by the hour, so it changes as they come.
  assert.equal(
    home.rates[0] + bread,
    yields(0, 3) - rule(7, 5) * home.troops[3]
  );
  assert.equal(home.rates[4], yields(4, 0));
  for (const what of [10, 14]) {
    await ask({ op: "construir", town: 1, what });
  }
  const price = (kind, r) => rule(1, kind, 1, r);
  state = await wait((s) => !s.towns[0].jobs.length);
  assert.equal(state.towns[0].levels[10], 1);
  assert.equal(state.towns[0].levels[14], 1);
  const hides = yields(4, 1);
  assert.equal(state.towns[0].rates[4], hides);
  assert.equal(
    state.towns[0].rates[0] + rule(88) * state.towns[0].people,
    yields(0, 3, 1) + Math.floor(hides * rule(48))
  );
  // Each lot costs what its work costs.
  for (const r of [1, 2, 3]) {
    assert.equal(state.towns[0].res[r], 90_000 - price(1, r) - price(10, r));
  }
  await ask({ op: "construir", town: 1, what: 15 });
  state = await wait((s) => !s.towns[0].jobs.length);
  assert.equal(state.towns[0].rates[4], yields(4, 1, 1));
  assert.equal(
    (await play(0, { op: "construir", town: 1, what: 17 })).status,
    409
  );
});
