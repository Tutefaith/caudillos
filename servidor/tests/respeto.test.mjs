import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

// Respect on the compiled worker: what earns it and what costs it, who follows
// a caudillo for it and what becomes of them.

const WORLD = "virreinato-2";
const HOUR = 3_600_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const rule = await rules();
const [RANQUELES, PAMPAS] = [1, 3];
const [BONAERENSES, LITORAL] = [2, 3];
const LEVELS = [8, 3, 3, 3, 3, 9, 6, 3, 0, 0];
const [GIFT, TREATY, , , BATTLE, RAID, BROKEN] = [0, 1, 2, 3, 4, 5, 6].map(
  (n) => rule(233, n)
);

/** The free cell closest to some coordinates that passes a check. */
function place(lon, lat, fits = () => true) {
  const [cx, cy] = [(lon + 74.6) / 0.125, (-14.2 - lat) / 0.11];
  let best;
  for (let y = 0; y < 248; y++) {
    for (let x = 0; x < 228; x++) {
      const far = Math.hypot(x - cx, y - cy);
      if (rule(24, x, y) && !(best && best[0] <= far) && fits(x, y)) {
        best = [far, x, y];
      }
    }
  }
  return best.slice(1);
}
/** A camp of outlaws of some size, and a free cell next to it. */
function outlaws(level) {
  for (let y = 100; y < 190; y++) {
    for (let x = 60; x < 160; x++) {
      if (rule(15, x, y) === level && rule(13, x, y) % 32 < 24) {
        for (const [dx, dy] of [
          [2, 0],
          [0, 2],
          [-2, 0],
          [0, -2],
        ]) {
          if (rule(24, x + dx, y + dy) && !rule(90, x + dx, y + dy)) {
            return { camp: [x, y], home: [x + dx, y + dy] };
          }
        }
      }
    }
  }
}
const town = (id, owner, [x, y], more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: LEVELS,
    name: `Pueblo ${id}`,
    owner: `persona-${owner}`,
    res: [9000, 9000, 9000, 9000],
    rest: 0,
    troops: [30, 10, 20, 1],
    x,
    y,
    ...more,
  },
];
/** What is written for somebody who was already respected. */
const fame = (value, men = {}, at = 1, owner = 0) => [
  "INSERT OR REPLACE INTO respeto VALUES (?,?,?,?,6,3,?,?,1,0,'[]')",
  [`persona-${owner}`, value, value, Date.now(), JSON.stringify(men), at],
];
const home = (id = 1, owner = 0) => [
  "UPDATE player SET home=? WHERE id=?",
  [id, `persona-${owner}`],
];
const last = (state, kind) => state.reports.find((r) => r.kind === kind);
const until = async (play, what, seconds = 25) => {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
    const { data } = await play(0, { op: "estado" });
    if (what(data)) {
      return data;
    }
    await sleep(60);
  }
  return assert.fail(`Waited too long for ${what}`);
};
/** A world from before, brought up to date and with something else in it. */
async function begin(t, options, queries, bindings) {
  const { alive, write } = await past(t, { world: WORLD, ...options });
  const world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([home(), ...queries]);
  return { ...(await alive(bindings)), alive, write };
}
const close = (a, b, by = 0.05) =>
  assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`);

test("Respect", { concurrency: true }, async (t) => {
  await Promise.all([
    t.test("Good manners are talked about, up to a limit", manners),
    t.test("Outlaws follow whoever beats them", beaten),
    t.test("The party only goes with its caudillo", company),
    t.test("Riders of a nation follow, until the treaty is broken", nation),
    t.test("Defending a town", defence),
    t.test("Going against another caudillo is worth nothing", rivals),
  ]);
});

async function manners(t) {
  const { play } = await begin(
    t,
    { factions: [LITORAL], rows: [town(1, 0, place(-66, -33.6))] },
    [
      [
        "INSERT INTO hazana (owner,what,n,first) VALUES ('persona-0','batalla',7,0),('persona-0','victoria',4,0)",
        [],
      ],
    ]
  );
  const talk = (n, que) => play(0, { nation: n, op: "pueblo", que, town: 1 });
  let { data: state } = await play(0, { op: "estado" });
  // Everybody begins at zero, and what they fought before still shows.
  assert.equal(state.respeto.value, 0);
  assert.deepEqual([state.respeto.batallas, state.respeto.victorias], [7, 4]);
  assert.equal(state.respeto.room, 6);
  ({ data: state } = await talk(RANQUELES, "obsequio"));
  close(state.respeto.value, GIFT);
  ({ data: state } = await talk(RANQUELES, "tratado"));
  close(state.respeto.value, GIFT + TREATY);
  ({ data: state } = await talk(2, "obsequio"));
  ({ data: state } = await talk(2, "tratado"));
  // The day has nothing else to give, but the treaty is as good as any.
  close(state.respeto.value, 6);
  close(state.respeto.room, 0);
  assert.ok(state.pueblos.find((p) => p.id === 2).until > state.now);
  // Nobody follows somebody they have hardly heard of.
  const { data, status } = await talk(RANQUELES, "partida");
  assert.equal(status, 409);
  assert.ok(data.error);
}

async function beaten(t) {
  const { camp, home: spot } = outlaws(2);
  const [x, y] = camp;
  const world = await begin(
    t,
    {
      factions: [LITORAL],
      rows: [town(1, 0, spot, { troops: [12, 0, 0, 0] })],
    },
    [fame(30)],
    { DOMINIOS_PRISA: "600" }
  );
  const { play } = world;
  const attack = { kind: "ataque", op: "marchar", town: 1, x, y };
  const sent = await play(0, { ...attack, hero: true, troops: [12, 0, 0] });
  assert.equal(sent.status, 200, sent.data.error);
  let state = await until(play, (s) => last(s, "batalla"));
  const fight = last(state, "batalla");
  assert.equal(fight.won, true);
  if (fight.heroFell) {
    // Nobody follows whoever is carried home.
    assert.equal(fight.followers, undefined);
    return;
  }
  close(fight.respect, BATTLE);
  assert.equal(fight.followers, rule(239, 2));
  assert.deepEqual(state.respeto.men, { 0: fight.followers });
  state = await until(play, (s) => !s.marches.length);
  assert.equal(state.respeto.town, 1);
  assert.equal(state.hero.home, 1);
  assert.equal(state.towns[0].troops[0], fight.left[0] + fight.followers);
  close(state.respeto.value, 30 + BATTLE, 0.3);
}

async function company(t) {
  const spot = place(-66, -33.6);
  const other = place(
    -65.4,
    -33.6,
    (x, y) => Math.hypot(x - spot[0], y - spot[1]) > 2
  );
  const world = await begin(
    t,
    {
      factions: [LITORAL],
      rows: [
        town(1, 0, spot, { troops: [10, 0, 6, 0] }),
        town(2, 0, other, { troops: [0, 0, 0, 0] }),
      ],
    },
    [fame(90, { 0: 4, [RANQUELES]: 2 })],
    { DOMINIOS_PRISA: "600" }
  );
  const { play } = world;
  const move = {
    kind: "refuerzo",
    op: "marchar",
    town: 1,
    x: other[0],
    y: other[1],
  };
  let answer = await play(0, { ...move, troops: [7, 0, 0] });
  assert.equal(answer.status, 409);
  assert.ok(answer.data.error.includes("partida"));
  answer = await play(0, { op: "licenciar", town: 1, troops: [0, 0, 5] });
  assert.ok(answer.data.error.includes("partida"));
  // Those who are not of the party go wherever they are told.
  answer = await play(0, { ...move, troops: [6, 0, 0] });
  assert.equal(answer.status, 200, answer.data.error);
  let state = await until(play, (s) => !s.marches.length);
  assert.deepEqual(state.towns[1].troops, [6, 0, 0, 0, 0]);
  assert.equal(state.respeto.town, 1);
  // The caudillo may go alone.
  answer = await play(0, {
    ...move,
    hero: true,
    partida: false,
    troops: [0, 0, 0],
  });
  assert.equal(answer.data.respeto.town, 1);
  state = await until(play, (s) => s.hero.home === 2);
  assert.deepEqual(state.towns[0].troops, [4, 0, 6, 0, 0]);
  answer = await play(0, {
    ...move,
    hero: true,
    town: 2,
    troops: [0, 0, 0],
    x: spot[0],
    y: spot[1],
  });
  assert.equal(answer.status, 200, answer.data.error);
  await until(play, (s) => s.hero.home === 1);
  // And then with all of them, who are not counted among those chosen.
  answer = await play(0, { ...move, hero: true, troops: [0, 0, 1] });
  assert.equal(answer.status, 200, answer.data.error);
  assert.deepEqual(answer.data.marches[0].troops, [4, 0, 3, 0, 0]);
  assert.equal(answer.data.respeto.town, 0);
  state = await until(play, (s) => s.hero.home === 2);
  assert.equal(state.respeto.town, 2);
  assert.deepEqual(state.respeto.men, { 0: 4, [RANQUELES]: 2 });
  assert.deepEqual(state.towns[1].troops, [10, 0, 3, 0, 0]);
  // Until they are told goodbye.
  assert.equal((await play(0, { op: "partida", que: "otra" })).status, 409);
  answer = await play(0, { abierta: false, op: "partida", que: "abrir" });
  assert.equal(answer.data.respeto.abierta, false);
  answer = await play(0, { op: "partida", que: "despedir" });
  assert.deepEqual(answer.data.respeto.men, {});
  assert.deepEqual(answer.data.towns[1].troops, [6, 0, 1, 0, 0]);
  answer = await play(0, { op: "partida", que: "despedir" });
  assert.equal(answer.status, 409);
}

async function nation(t) {
  const inside = place(-60, -36.4, (x, y) => rule(90, x, y) === PAMPAS);
  const spot = place(-59.6, -35.6, (x, y) => !rule(90, x, y));
  const world = await begin(
    t,
    { factions: [BONAERENSES], rows: [town(1, 0, spot)] },
    [fame(70, { 0: 2 })],
    { DOMINIOS_PRISA: "2000" }
  );
  const { play } = world;
  const talk = (que) => play(0, { nation: PAMPAS, op: "pueblo", que, town: 1 });
  let answer = await talk("partida");
  assert.ok(answer.data.error.includes("tratado"));
  await talk("tratado");
  answer = await talk("partida");
  assert.equal(answer.status, 200, answer.data.error);
  let { data: state } = answer;
  assert.deepEqual(state.respeto.men, { 0: 2, [PAMPAS]: rule(240, 0) });
  assert.equal(state.towns[0].troops[2], 20 + rule(240, 0));
  close(state.respeto.asked - state.now, (rule(240, 2) * HOUR) / 2000, 5000);
  // They leave when the caudillo settles on their land, and it is remembered.
  const before = state.respeto.value;
  answer = await play(0, {
    kind: "fundar",
    name: "La Blanca",
    op: "marchar",
    town: 1,
    x: inside[0],
    y: inside[1],
  });
  assert.equal(answer.status, 200, answer.data.error);
  state = await until(play, (s) => last(s, "agravio"));
  assert.equal(last(state, "agravio").broken, true);
  assert.deepEqual(state.respeto.men, { 0: 2 });
  assert.equal(state.towns[0].troops[2], 20);
  assert.ok(state.respeto.value < before + BROKEN + 1);
}

async function defence(t) {
  const spot = place(-66, -33.6);
  const now = Date.now();
  const raid = (id, troops) => [
    "march",
    {
      arrive: now + 900_000,
      depart: now - 9000,
      fx: spot[0],
      fy: spot[1] + 6,
      hero: 0,
      id,
      kind: "ataque",
      loot: [0, 0, 0, 0],
      name: "",
      origin: 0,
      owner: "~p1.0",
      play: 0,
      troops,
      x: spot[0],
      y: spot[1],
    },
  ];
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [
      town(1, 0, spot, { troops: [40, 0, 40, 0] }),
      raid(7, [30, 0, 30, 0]),
    ],
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([
    fame(90, { 0: 10, [RANQUELES]: 10 }),
    ["UPDATE march SET arrive=? WHERE id=7", [Date.now()]],
  ]);
  world = await alive();
  const state = await until(world.play, (s) => last(s, "batalla"));
  const fight = last(state, "batalla");
  assert.equal(fight.side, 1);
  const [{ troops }] = state.towns;
  const { 0: men = 0, [RANQUELES]: riders = 0 } = state.respeto.men;
  if (fight.won) {
    // Also without the caudillo.
    close(fight.respect, RAID);
  }
  // The party falls like the rest of the defenders.
  assert.ok(sum(troops) < 80);
  close(men, troops[0] / 4, 1);
  close(riders, troops[2] / 4, 1);
}

async function rivals(t) {
  const { home: spot } = outlaws(2);
  const next = place(
    -66,
    -33.6,
    (x, y) => Math.hypot(x - spot[0], y - spot[1]) > 3
  );
  const world = await begin(
    t,
    {
      factions: [LITORAL, 0],
      rows: [
        town(1, 0, next, { troops: [40, 0, 20, 0] }),
        town(2, 1, [next[0] + 2, next[1]], { troops: [30, 0, 10, 0] }),
      ],
    },
    [fame(40, { 0: 5 })],
    { DOMINIOS_PRISA: "600" }
  );
  const { play } = world;
  const answer = await play(0, {
    hero: true,
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [35, 0, 20],
    x: next[0] + 2,
    y: next[1],
  });
  assert.equal(answer.status, 200, answer.data.error);
  const state = await until(play, (s) => last(s, "batalla"));
  assert.equal(last(state, "batalla").respect, undefined);
  assert.equal(last(state, "batalla").followers, undefined);
  assert.ok(state.respeto.value <= 40);
  assert.equal(state.respeto.room, 6);
}
