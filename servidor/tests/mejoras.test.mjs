import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

// What the smithy improves, on the compiled worker: one at a time, better
// harvests, and soldiers who fight with what they had when they set out.

const LITORAL = 3;
const LEVELS = [8, 3, 3, 3, 3, 9, 6, 3, 0, 0, 2, 3, 1, 0, 2, 1, 1, 1];
const rule = await rules();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The free cell closest to some coordinates. */
function place(lon, lat) {
  const [cx, cy] = [(lon + 74.6) / 0.125, (-14.2 - lat) / 0.11];
  let best = [1e9];
  for (let y = 0; y < 248; y++) {
    for (let x = 0; x < 228; x++) {
      const far = Math.hypot(x - cx, y - cy);
      if (far < best[0] && rule(24, x, y)) {
        best = [far, x, y];
      }
    }
  }
  return best.slice(1);
}
const [X, Y] = place(-66, -33.6);
const town = [
  "town",
  {
    at: Date.now(),
    city: 0,
    id: 1,
    levels: LEVELS.slice(0, 10),
    name: "Pueblo",
    owner: "persona-0",
    res: [9000, 9000, 9000, 9000],
    rest: 0,
    troops: [10, 0, 0, 0],
    x: X,
    y: Y,
  },
];
const forge = (level) => [
  "UPDATE town SET levels=json_set(levels,'$[17]',?) WHERE id=1",
  [level],
];
const crafted = (what, level) => [
  "INSERT OR REPLACE INTO mejora (town,what,level) VALUES (1,?,?)",
  [what, level],
];
/** Riders of a nation who are about to arrive. */
const raid = () => [
  "INSERT INTO march (id,owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,foeplay,depart,arrive) VALUES (7,'~p1.0','ataque',0,?,?,?,?,'[6,0,14,0]',0,'[0,0,0,0,0]','',0,0,?,?)",
  [X, Y, X, Y + 6, Date.now() - 9000, Date.now()],
];
async function begin(t, queries, bindings) {
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [town],
    world: "virreinato-2",
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([["UPDATE player SET home=0,shield=0", []], ...queries]);
  world = await alive(bindings);
  return { ...world, alive, write };
}
async function until(play, what, seconds = 25) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
    const { data } = await play(0, { op: "estado" });
    if (what(data)) {
      return data;
    }
    await sleep(60);
  }
  return assert.fail(`Waited too long for ${what}`);
}
const fought = (state) => state.reports.find((r) => r.kind === "batalla");

test("What the smithy improves", { concurrency: true }, async (t) => {
  await Promise.all([
    t.test("One at a time, paid and kept", orders),
    t.test("Tools add to the harvest of their goods", harvest),
    t.test("Defenders fight with what their town has", defended),
    t.test("Soldiers carry what they set out with", carried),
  ]);
});

async function orders(t) {
  const { alive, close, play, write } = await begin(t, [], {
    DOMINIOS_PRISA: "3600",
  });
  let answer = await play(0, { op: "mejorar", town: 1, what: 0 });
  assert.equal(answer.status, 409);
  assert.ok(answer.data.error.includes("herrería"));
  await close();
  await write([forge(1)]);
  const world = await alive({ DOMINIOS_PRISA: "3600" });
  for (const what of [-1, 5, 1.5, "0", undefined]) {
    const bad = await world.play(0, { op: "mejorar", town: 1, what });
    assert.ok(bad.status >= 400, `${what} went through`);
  }
  answer = await world.play(0, { op: "mejorar", town: 1, what: 0 });
  assert.equal(answer.status, 200, answer.data.error);
  const [{ crafts, jobs }] = answer.data.towns;
  assert.deepEqual(crafts, [0, 0, 0, 0, 0]);
  assert.ok(jobs.some((j) => j.kind === "mejora" && j.what === 0));
  answer = await world.play(0, { op: "mejorar", town: 1, what: 2 });
  assert.equal(answer.status, 409);
  assert.ok(answer.data.error.includes("otra mejora"));
  const state = await until(world.play, (s) => s.towns[0].crafts[0] === 1);
  assert.ok(!state.towns[0].jobs.some((j) => j.kind === "mejora"));
  // The second level needs a better smithy.
  answer = await world.play(0, { op: "mejorar", town: 1, what: 0 });
  assert.equal(answer.status, 409);
  assert.ok(answer.data.error.includes("nivel 4"));
  await world.close();
  await write([crafted(0, 3), forge(10)]);
  const last = await alive();
  answer = await last.play(0, { op: "mejorar", town: 1, what: 0 });
  assert.equal(answer.status, 409);
  assert.deepEqual(
    answer.data.towns?.[0].crafts ?? [3, 0, 0, 0, 0],
    [3, 0, 0, 0, 0]
  );
}

async function harvest(t) {
  const { alive, close, play, write } = await begin(t, [forge(1)]);
  const gives = async (ask) =>
    (await ask(0, { op: "estado" })).data.towns[0].gives;
  const before = await gives(play);
  await close();
  await write([crafted(2, 3), crafted(4, 1)]);
  const after = await gives((await alive()).play);
  const grown = before.map((n, r) => after[r] / n);
  assert.ok(grown[0] > 1.03 && grown[0] < 1.13, `${grown}`);
  assert.equal(after[1], before[1]);
  assert.ok(grown[2] > 1 && grown[2] < 1.05, `${grown}`);
  assert.ok(grown[3] > 1 && grown[3] < 1.05, `${grown}`);
  assert.equal(after[4], before[4]);
}

async function defended(t) {
  const { play } = await begin(t, [
    forge(1),
    crafted(0, 2),
    crafted(1, 1),
    raid(),
  ]);
  const { kits, side } = fought(await until(play, fought));
  assert.equal(side, 1);
  assert.deepEqual(kits, [
    [0, 0],
    [2, 1],
  ]);
}

/** The closest outlaws, and not too many of them. */
function outlaws() {
  let best = [1e9];
  for (let y = Y - 14; y <= Y + 14; y++) {
    for (let x = X - 14; x <= X + 14; x++) {
      const far = Math.hypot(x - X, y - Y);
      if (far < best[0] && rule(15, x, y) === 1) {
        best = [far, x, y];
      }
    }
  }
  return best.slice(1);
}

async function carried(t) {
  const { alive, close, play, write } = await begin(
    t,
    [
      forge(4),
      crafted(0, 1),
      ["UPDATE town SET troops='[60,0,0,0]' WHERE id=1", []],
    ],
    { DOMINIOS_PRISA: "60" }
  );
  const [x, y] = outlaws();
  const answer = await play(0, {
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [40, 0, 0],
    x,
    y,
  });
  assert.equal(answer.status, 200, answer.data.error);
  // The smithy gets better after they left, and that is no use to them.
  await close();
  await write([crafted(0, 3), crafted(1, 3)]);
  const world = await alive({ DOMINIOS_PRISA: "600" });
  const { kits } = fought(await until(world.play, fought, 50));
  assert.deepEqual(kits, [
    [1, 0],
    [0, 0],
  ]);
}
