import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const NEW = "virreinato-2";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rule = await rules();
const CAMP = 3;
const HASTE = 700;
const HOUR = 3_600_000;
const [SILVER, , WOOD] = [0, 1, 2];
const sum = (all) => all.reduce((a, b) => a + b, 0);
const apart = ([a, b], [x, y]) => Math.hypot(a - x, b - y);
const cities = Array.from({ length: 36 }, (_, n) => [
  rule(22, n + 1, 0),
  rule(22, n + 1, 1),
]);

/** Ground to live on around a city, far from it and apart from each other. */
function around([x, y], count) {
  const found = [];
  for (let far = 5; far < 14 && found.length < count; far++) {
    for (let turn = 0; turn < 24 && found.length < count; turn++) {
      const angle = (turn * Math.PI) / 12;
      const cell = [
        Math.round(x + far * Math.cos(angle)),
        Math.round(y + far * Math.sin(angle)),
      ];
      if (
        rule(24, ...cell) &&
        !rule(58, ...cell) &&
        rule(390, ...cell, 0.5) >= 0 &&
        [...cities, ...found].every((c) => apart(c, cell) >= 4)
      ) {
        found.push(cell);
      }
    }
  }
  assert.equal(found.length, count);
  return found;
}
// San Luis: hills and plains.
const [home, near, other, spare] = around(cities[6], 4);
const LEVELS = [5, 3, 3, 3, 3, 6, 6, 3, 0, 6, ...new Array(7).fill(0)];
const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS.slice(0, 10),
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: [20_000, 5000, 5000, 5000, 5000],
    rest: 0,
    troops: [60, 40, 20, 0],
    x,
    y,
    ...more,
  },
];

/** 0 and 1 are neighbours, and there is a place between them. */
async function open(t, { kind = WOOD, left, size = 0, ...more } = {}) {
  const haste = more.haste ?? HASTE;
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [town(1, 0, home, more.town), town(2, 1, other)],
    world: NEW,
  });
  const bindings = { DOMINIOS_PRISA: String(haste) };
  let world = await alive(bindings);
  const ask = async (n, order, refused) => {
    const { data, status } = await world.play(n, order);
    if (refused) {
      assert.equal(status, 409, JSON.stringify(order));
      assert.ok(data.error.includes(refused), data.error);
    } else {
      assert.equal(status, 200, `${JSON.stringify(order)} ${data.error}`);
    }
    return data;
  };
  const look = (n) => ask(n, { mapa: true, op: "estado" });
  const wait = async (n, what) => {
    for (const end = Date.now() + 25_000; Date.now() < end; ) {
      const state = await look(n);
      if (what(state)) {
        return state;
      }
      await sleep(50);
    }
    return assert.fail(`Waited too long for ${what}`);
  };
  const edit = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(bindings);
  };
  await ask(0, { op: "estado" });
  await ask(1, { op: "estado" });
  await edit([
    "INSERT INTO veta (id,x,y,kind,size,left,at) VALUES (1,?,?,?,?,?,?)",
    [...near, kind, size, left ?? rule(391, kind, size), Date.now()],
  ]);
  return { ask, edit, look, wait };
}
const send = (more = {}) => ({
  hands: 10,
  op: "faena",
  town: 1,
  troops: [5, 0, 0],
  x: near[0],
  y: near[1],
  ...more,
});
const everybody = (t) => t.people + t.mouths;
const still = (s) => !s.marches.length;
const working = (s) => s.posts.length > 0;

test("People go to work a rich place and send what they get", async (t) => {
  // Eight hours between carts are twelve seconds.
  const { ask, look, wait } = await open(t, { haste: 2400 });
  let state = await look(0);
  const before = state.towns[0];
  assert.deepEqual(state.map.vetas, [[1, ...near, WOOD, 0, 100, 0, 0]]);
  await ask(0, send({ x: 1, y: 1 }), "ya no queda");
  await ask(0, send({ hands: 3 }), "entre 4 y 10");
  await ask(0, send({ hands: 11 }), "entre 4 y 10");
  await ask(0, send({ troops: [1, 0, 0] }), "entre 2 y 30");
  await ask(0, send({ troops: [31, 0, 0] }), "entre 2 y 30");
  await ask(0, send({ troops: "todos" }), "guardia");
  state = await ask(0, send());
  assert.equal(state.marches[0].kind, "veta");
  assert.equal(state.marches[0].gente, 10);
  // They are out of the town, but it still feeds and pays them.
  const [now] = state.towns;
  // At this pace a slow machine sees some be born or grow up meanwhile.
  const alike = (a, b) => assert.ok(Math.abs(a - b) < 2, `${a} and ${b}`);
  const young = ({ folk }) => sum(folk.slice(0, 6));
  alike(sum(now.folk), sum(before.folk) - 10);
  alike(young(now), young(before));
  alike(everybody(now), everybody(before));
  assert.equal(state.marches[0].loot[1], rule(396, 0));
  await ask(0, send(), "uno por caudillo");

  state = await wait(0, working);
  const [post] = state.posts;
  assert.equal(post.kind, CAMP);
  assert.equal(post.hands, 10);
  assert.equal(post.vein, 1);
  assert.equal(post.each, rule(394, WOOD, 0, 10));
  assert.deepEqual(post.troops.slice(0, 3), [5, 0, 0]);
  assert.equal(state.reports[0].kind, "faena");
  // The cart leaves on its own and gets to the town.
  state = await wait(0, (s) => s.marches.some((m) => m.kind === "comercio"));
  const [cart] = state.marches;
  assert.ok(cart.loot[1] > 0);
  assert.equal(sum(cart.loot), cart.loot[1]);
  assert.ok(cart.loot[1] <= Math.ceil(post.each * rule(395, 4)) + 50);
  // They have less and less to do there.
  assert.ok(state.map.vetas[0][5] < 100);

  // Everybody comes back when told to.
  await ask(0, { op: "desarmar", post: post.id, town: 1 });
  state = await wait(0, (s) => still(s) && !working(s));
  assert.ok(everybody(state.towns[0]) >= everybody(before));
  assert.deepEqual(state.towns[0].troops, before.troops);
  assert.ok(sum(state.towns[0].folk) >= sum(before.folk));
});

test("A mine ends for good, and a wood grows back", async (t) => {
  const { ask, edit, look, wait } = await open(t, { kind: SILVER, left: 300 });
  await ask(0, send());
  let state = await wait(0, (s) => s.reports.some((r) => r.kind === "agotada"));
  const [told] = state.reports.filter((r) => r.kind === "agotada");
  assert.equal(told.mine, true);
  assert.deepEqual(state.map.vetas, []);
  state = await wait(0, still);
  assert.equal(state.posts.length, 0);
  // All that there was got home, in one go or in a few.
  const got = sum(
    state.reports.flatMap((r) => (r.loot ? [r.loot[2] ?? 0] : []))
  );
  assert.ok(got >= 295 || state.towns[0].res[2] > 5000, String(got));
  await ask(0, send(), "ya no queda");

  // A wood with almost nothing is still there, but nobody can go yet.
  await edit([
    "UPDATE veta SET kind=?, left=?, at=?",
    [WOOD, 0, Date.now() + HOUR],
  ]);
  state = await look(0);
  const [wood] = state.map.vetas;
  assert.deepEqual(wood.slice(0, 6), [1, ...near, WOOD, 0, 0]);
  assert.ok(wood[7] > Date.now());
  await ask(0, send(), "recuperando");
  // After a quarter of the time that it takes there is enough.
  const days = rule(393, WOOD, 5);
  await edit([
    "UPDATE veta SET at=?",
    [Date.now() - (0.3 * days * 24 * HOUR) / HASTE],
  ]);
  state = await look(0);
  assert.ok(Math.abs(state.map.vetas[0][5] - 31) < 5);
  await ask(0, send());
});

test("Each size is for whoever has the comandancia for it", async (t) => {
  const { ask, edit } = await open(t, { size: 1 });
  const at = (level) => [
    "UPDATE town SET levels=? WHERE id=1",
    [JSON.stringify([level, ...LEVELS.slice(1)])],
  ];
  await edit(at(3));
  await ask(0, send(), "comandancia en nivel 4");
  await edit(at(9), "UPDATE veta SET size=0");
  await ask(0, send(), "Es chico para vos");
  await edit(at(8), "UPDATE veta SET size=1");
  await ask(0, send({ hands: 20 }));
});

test("Somebody else can take it, and nobody at work is hurt", async (t) => {
  const { ask, look, wait } = await open(t);
  await ask(0, send({ troops: [2, 0, 0] }));
  let state = await wait(0, working);
  const people = everybody(state.towns[0]);
  // Nobody can send people where there is somebody else's.
  await ask(1, { ...send(), town: 2 }, "hay que ganárselo");
  await ask(1, {
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 2,
    troops: [40, 30, 10],
    x: near[0],
    y: near[1],
  });
  state = await wait(0, (s) => !working(s));
  state = await wait(0, still);
  // Only soldiers may be missing.
  assert.ok(everybody(state.towns[0]) >= people - 2);
  // The winner has the first say.
  const theirs = (await look(1)).map.vetas[0];
  assert.ok(theirs[6] > Date.now());
  await ask(0, send(), "prioridad");
  await wait(1, still);
  await ask(1, { ...send(), town: 2 });
  state = await wait(1, working);
  assert.equal(state.posts[0].kind, CAMP);
});

test("Whoever gets there late comes back with everything", async (t) => {
  const { ask, edit, wait } = await open(t);
  const { towns } = await ask(0, { op: "estado" });
  await ask(0, send());
  await edit("DELETE FROM veta");
  const state = await wait(0, still);
  assert.equal(state.reports[0].kind, "sinlugar");
  assert.equal(state.reports[0].why, "agotada");
  assert.ok(everybody(state.towns[0]) >= everybody(towns[0]));
  assert.deepEqual(state.towns[0].troops, towns[0].troops);
});

test("They can be called back before they get there", async (t) => {
  const { ask, wait } = await open(t, { haste: 60 });
  const before = (await ask(0, { op: "estado" })).towns[0];
  const { marches } = await ask(0, send());
  let state = await ask(0, { march: marches[0].id, op: "volver" });
  assert.equal(state.marches[0].kind, "vuelta");
  assert.equal(state.marches[0].gente, 10);
  state = await wait(0, still);
  assert.ok(everybody(state.towns[0]) >= everybody(before));
  assert.deepEqual(state.towns[0].troops, before.troops);
});

test("Whoever does not come back for days leaves the place", async (t) => {
  // Three days are a quarter of an hour, and a cart leaves in two and a half.
  const { ask, edit, wait } = await open(t, { haste: 300 });
  await ask(0, send());
  await wait(0, working);
  // Nothing is drawn in this world, so nobody had counted their visits.
  await edit(
    `INSERT INTO fate (owner,at,seen) VALUES ('persona-0',${Date.now() + HOUR},1)`,
    "UPDATE post SET due=1, warned=1"
  );
  await ask(1, { op: "estado" });
  const state = await wait(0, (s) => !working(s));
  assert.ok(state.reports.some((r) => r.kind === "dejada"));
  assert.equal(state.map.vetas.length, 1);
  await wait(0, still);
});

test("Nobody builds on a rich place", async (t) => {
  const { ask } = await open(t);
  await ask(
    0,
    {
      kind: "mangrullo",
      name: "La Loma",
      op: "levantar",
      town: 1,
      troops: [2, 0, 0],
      x: near[0],
      y: near[1],
    },
    "lugar rico"
  );
});

test("Places turn up near those who play, and only they hear of them", async (t) => {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [town(1, 0, home), town(2, 1, spare)],
    world: NEW,
  });
  // With chance on, as in the real worlds. When it opens nobody has played, so
  // the first search that finds them is the next one.
  let world = await alive({ DOMINIOS_SUERTE: "" });
  await world.play(0, { op: "estado" });
  await world.play(1, { op: "estado" });
  await world.close();
  await write([[`UPDATE rastreo SET at=${Date.now() - 1000}`, []]]);
  world = await alive({ DOMINIOS_SUERTE: "" });
  const { data: state } = await world.play(0, { mapa: true, op: "estado" });
  assert.ok(state.map.vetas.length > 0);
  for (const [, x, y, kind, size] of state.map.vetas) {
    assert.ok(apart([x, y], home) <= rule(395, kind < 2 ? 1 : 0));
    assert.ok(
      LEVELS[0] >= rule(396, size, 1) && LEVELS[0] <= rule(396, size, 2)
    );
    assert.ok(size <= rule(399, x, y, kind));
  }
});

test("A world from before looks for places once, and from today", async (t) => {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [town(1, 0, home), town(2, 1, other)],
    world: NEW,
  });
  // One that never looked, and one that spent a month asleep.
  for (const before of [
    "DELETE FROM rastreo",
    `UPDATE rastreo SET at=${Date.now() - 30 * 24 * HOUR}`,
  ]) {
    let world = await alive({ DOMINIOS_SUERTE: "" });
    await world.play(0, { op: "estado" });
    await world.close();
    await write([
      ["DELETE FROM veta", []],
      ["DELETE FROM report", []],
      [`UPDATE fate SET seen=${Date.now()}`, []],
      [before, []],
    ]);
    const opened = Date.now();
    world = await alive({ DOMINIOS_SUERTE: "" });
    const { data } = await world.play(0, { mapa: true, op: "estado" });
    const told = data.reports.filter((r) => r.kind === "veta");
    assert.equal(told.length, 1);
    assert.ok(told[0].at >= opened, String(told[0].at));
    assert.ok(data.map.vetas.length > 0);
    await world.close();
  }
});
