import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

// The indigenous nations on the compiled worker: treaties, visits, raids that
// leave a camp and go back to it, and riders who catch them on the way.

const WORLD = "virreinato-2";
const HOUR = 3_600_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const rule = await rules();
const [RANQUELES, SALINAS, PAMPAS, , , MANZANEROS] = [1, 2, 3, 4, 5, 6];
const LITORAL = 3;
const BONAERENSES = 2;
const LEVELS = [8, 3, 3, 3, 3, 9, 6, 3, 0, 0];

/** The free cell closest to some coordinates that passes a check. */
function place(lon, lat, fits = () => true) {
  const [cx, cy] = [(lon + 74.6) / 0.125, (-14.2 - lat) / 0.11];
  let best;
  for (let y = 0; y < 248; y++) {
    for (let x = 0; x < 228; x++) {
      const far = Math.hypot(x - cx, y - cy);
      if (
        rule(24, x, y) &&
        !rule(15, x, y) &&
        !(best && best[0] <= far) &&
        fits(x, y)
      ) {
        best = [far, x, y];
      }
    }
  }
  return best.slice(1);
}
const border = (x, y) => rule(41, x, y) >= 0 && !rule(90, x, y);
const sanLuis = place(-66, -33.6, border);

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
// As if the nations had been in this world from its first day.
const NO_TRUCE = ["UPDATE bond SET at=0 WHERE owner='~'", []];
async function settled(alive, write) {
  const world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([NO_TRUCE, ["DELETE FROM fate", []]]);
}
const last = (state, kind) => state.reports.find((r) => r.kind === kind);
const people = (state, id) => state.pueblos.find((p) => p.id === id);

test("The indigenous nations", { concurrency: true }, async (t) => {
  await Promise.all([
    t.test("Gifts, treaties and what others hear", treaties),
    t.test("Settling on their land", land),
    t.test("A raid leaves a camp and goes home with the cattle", raid),
    t.test("A treaty turns raids into visits", visits),
    t.test("What was going on before there were camps", before),
    t.test("A world from before gets some days of peace", truce),
  ]);
});

async function treaties(t) {
  const { alive } = await past(t, {
    factions: [LITORAL],
    rows: [town(1, 0, sanLuis)],
    world: WORLD,
  });
  const { play } = await alive();
  const talk = (nation, que) => play(0, { nation, op: "pueblo", que, town: 1 });
  let { data: state } = await play(0, { mapa: true, op: "estado" });
  const start = people(state, RANQUELES);
  assert.equal(start.value, rule(95, RANQUELES, LITORAL));
  assert.equal(start.until, 0);
  assert.equal(start.near, true);
  // Whoever is far away is not even listed.
  assert.equal(people(state, MANZANEROS), undefined);
  // Nobody has seen a camp from there yet.
  assert.deepEqual(state.map.camps, []);

  let answer = await talk(MANZANEROS, "obsequio");
  assert.equal(answer.status, 409);
  assert.ok(answer.data.error.includes("dónde acampan"));
  for (const wrong of [0, 16, 1.5, "1", null]) {
    assert.equal((await talk(wrong, "obsequio")).status, 409);
  }
  assert.equal((await talk(RANQUELES, "conquista")).status, 409);

  const [{ res }] = state.towns;
  ({ data: state } = await talk(RANQUELES, "obsequio"));
  const size = sum(LEVELS);
  assert.equal(people(state, RANQUELES).value, start.value + rule(97, 0));
  assert.ok(
    Math.abs(state.towns[0].res[0] - (res[0] - rule(101, size, 0))) < 20
  );
  // The people of Salinas Grandes hear about it; the pampas do not like it.
  assert.equal(
    people(state, SALINAS).value,
    rule(95, SALINAS, LITORAL) + rule(98, rule(97, 0), RANQUELES, SALINAS)
  );
  assert.ok(people(state, PAMPAS).value < rule(95, PAMPAS, LITORAL));
  answer = await talk(RANQUELES, "obsequio");
  assert.ok(answer.data.error.includes("hace poco"));

  answer = await talk(RANQUELES, "auxiliares");
  assert.ok(answer.data.error.includes("tratado"));
  ({ data: state } = await talk(RANQUELES, "tratado"));
  const { until: end, value } = people(state, RANQUELES);
  assert.ok(Math.abs(end - state.now - rule(106, 3) * HOUR) < 5000);
  assert.equal(value, start.value + rule(97, 0) + rule(97, 1));
  answer = await talk(RANQUELES, "tratado");
  assert.ok(answer.data.error.includes("sigue en pie"));
  answer = await talk(RANQUELES, "auxiliares");
  assert.ok(answer.data.error.includes("confían"));

  const hides = state.towns[0].res[4];
  ({ data: state } = await talk(RANQUELES, "trueque"));
  assert.ok(
    Math.abs(state.towns[0].res[4] - hides - rule(103, size, value, 1)) < 20
  );
  answer = await talk(RANQUELES, "trueque");
  assert.ok(answer.data.error.includes("hace poco"));
  // There is no order to attack a camp.
  const [x, y] = [rule(92, 0, 1), rule(92, 0, 2)];
  answer = await play(0, {
    kind: "ataque",
    op: "marchar",
    town: 1,
    troops: [5, 0, 0],
    x,
    y,
  });
  assert.equal(answer.status, 409);
}

async function land(t) {
  // Inside the lands of the pampas, where the province of Buenos Aires ends.
  const inside = (x, y) => rule(90, x, y) === PAMPAS;
  const site = place(-60, -36.4, inside);
  const home = place(-59.6, -35.6, (x, y) => !rule(90, x, y));
  const { alive } = await past(t, {
    factions: [BONAERENSES],
    rows: [town(1, 0, home)],
    world: WORLD,
  });
  const { play } = await alive({ DOMINIOS_PRISA: "2000" });
  let { data: state } = await play(0, {
    nation: PAMPAS,
    op: "pueblo",
    que: "tratado",
    town: 1,
  });
  const { value } = people(state, PAMPAS);
  assert.ok(value >= rule(95, PAMPAS, BONAERENSES) + rule(97, 1));
  const spears = state.towns[0].troops[2];
  ({ data: state } = await play(0, {
    nation: PAMPAS,
    op: "pueblo",
    que: "auxiliares",
    town: 1,
  }));
  // They stay with whoever called them, but are not their soldiers.
  assert.equal(state.towns[0].troops[2], spears);
  assert.equal(state.auxiliares.n, rule(105, sum(LEVELS), 0));
  // Friends with a treaty tell what they see around their camps.
  ({ data: state } = await play(0, { mapa: true, op: "estado" }));
  assert.ok(state.map.camps.some(([, nation]) => nation === PAMPAS));

  const answer = await play(0, {
    kind: "fundar",
    name: "La Blanca",
    op: "marchar",
    town: 1,
    x: site[0],
    y: site[1],
  });
  assert.equal(answer.status, 200, answer.data.error);
  state = await until(play, (s) => last(s, "agravio"));
  assert.equal(last(state, "agravio").broken, true);
  assert.equal(last(state, "agravio").nation, PAMPAS);
  assert.ok(people(state, PAMPAS).until <= state.now);
  assert.ok(people(state, PAMPAS).value < value - 40);
  assert.equal(state.auxiliares, undefined);
}

async function raid(t) {
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [town(1, 0, sanLuis, { troops: [0, 0, 0, 0] })],
    world: WORLD,
  });
  const HASTE = 3000;
  await settled(alive, write);
  let world = await alive({
    DOMINIOS_PRISA: String(HASTE),
    DOMINIOS_SUERTE: "1",
  });
  let state = await until(world.play, (s) => s.threats.length);
  const [threat] = state.threats;
  assert.ok([RANQUELES, SALINAS].includes(threat.nation), threat.user);
  assert.equal(last(state, "malon").nation, threat.nation);
  assert.ok(threat.arrive - state.now > (rule(40, 0) * HOUR * 0.9) / HASTE);
  assert.ok(threat.price[0] > 0);
  // They have not set out yet, so nobody knows where they come from.
  assert.equal(threat.seen, null);
  assert.equal(threat.route, undefined);
  assert.equal(threat.size, null);
  // From the town itself they can be seen once they are close.
  state = await until(world.play, (s) => s.threats[0]?.seen);
  const [{ route, seen }] = state.threats;
  assert.equal(seen.by.kind, "pueblo");
  assert.equal(
    rule(90, route[0], route[1]),
    threat.nation,
    "They left their land"
  );
  // Nobody is there to stop them.
  state = await until(world.play, (s) => s.robos.length);
  const [theft] = state.robos;
  assert.equal(theft.town, 1);
  assert.equal(theft.nation, threat.nation);
  assert.ok(sum(theft.loot) > 0);
  const told = last(state, "batalla");
  assert.equal(told.raid, true);
  assert.deepEqual(told.loot, theft.loot);
  const { play } = world;
  const chase = (troops) =>
    play(0, { march: theft.id, op: "perseguir", town: 1, troops });
  assert.equal((await chase([1, 0, 0])).status, 409);
  assert.equal(
    (await play(0, { march: 1e6, op: "perseguir", town: 1, troops: [0, 0, 0] }))
      .status,
    409
  );
  // Some riders happened to be back.
  await world.close();
  const now = Date.now();
  await write([
    ["UPDATE town SET troops='[0,0,80,0]' WHERE id=1", []],
    [
      "UPDATE march SET depart=?, arrive=? WHERE id=?",
      [now, now + 60_000, theft.id],
    ],
  ]);
  world = await alive({ DOMINIOS_PRISA: String(HASTE) });
  const before = (await world.play(0, { op: "estado" })).data;
  const riders = {
    kind: "ataque",
    march: theft.id,
    op: "perseguir",
    town: 1,
    troops: [0, 0, 80],
  };
  // Called back, they leave the robbers alone and can go after them again.
  let { data } = await world.play(0, riders);
  data = (await world.play(0, { march: data.marches[0].id, op: "volver" }))
    .data;
  assert.deepEqual(
    data.marches.map((m) => [m.kind, m.troops]),
    [["vuelta", [0, 0, 80, 0, 0]]]
  );
  assert.equal(data.robos.length, 1);
  await until(world.play, (s) => !s.marches.length);
  const wrong = await world.play(0, riders);
  assert.equal(wrong.status, 200, wrong.data.error);
  assert.equal(wrong.data.marches[0].kind, "persecucion");
  assert.equal(before.robos.length, 1);
  state = await until(world.play, (s) => last(s, "batalla")?.side === 0);
  const fight = last(state, "batalla");
  assert.equal(fight.won, true);
  assert.equal(fight.nation, threat.nation);
  assert.deepEqual(fight.loot, theft.loot);
  assert.equal(state.robos.length, 0);
  assert.equal(people(state, threat.nation).value < 0, true);
  state = await until(world.play, (s) => !s.marches.length);
  assert.ok(state.towns[0].troops[2] > 0);
}

async function visits(t) {
  // Every nation whose warriors could come has a treaty.
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [town(1, 0, sanLuis)],
    world: WORLD,
  });
  let world = await alive({ DOMINIOS_PRISA: "3000" });
  await world.play(0, { op: "estado" });
  await world.close();
  const now = Date.now();
  await write([
    NO_TRUCE,
    ...[RANQUELES, SALINAS].map((nation) => [
      "INSERT INTO bond VALUES ('persona-0',?,0,10,?,?,0,0,0)",
      [nation, now, now + 10 * 60_000],
    ]),
    ["DELETE FROM fate", []],
  ]);
  world = await alive({ DOMINIOS_PRISA: "3000", DOMINIOS_SUERTE: "11" });
  const state = await until(world.play, (s) => last(s, "visita"));
  assert.equal(state.threats.length, 0);
  assert.equal(last(state, "malon"), undefined);
  const { loot, nation } = last(state, "visita");
  assert.equal(loot[rule(94, nation, 1)], rule(104, sum(LEVELS)));
  // They told where they camp.
  const { data } = await world.play(0, { mapa: true, op: "estado" });
  assert.ok(data.map.camps.some(([, n]) => n === nation));
}

async function before(t) {
  const now = Date.now();
  const { alive, write } = await past(t, {
    factions: [LITORAL],
    rows: [
      town(1, 0, sanLuis),
      [
        "march",
        {
          arrive: now + 600_000,
          depart: now - 9000,
          fx: sanLuis[0],
          fy: sanLuis[1] + 12,
          hero: 0,
          id: 7,
          kind: "ataque",
          loot: [0, 0, 0, 0],
          name: "",
          origin: 0,
          owner: "~m31",
          play: 0,
          troops: [3, 0, 5, 0],
          x: sanLuis[0],
          y: sanLuis[1],
        },
      ],
    ],
    world: WORLD,
  });
  const world = await alive({ DOMINIOS_PRISA: "1000" });
  const { data: state } = await world.play(0, { op: "estado" });
  const [threat] = state.threats;
  assert.equal(threat.user, "Malón de Tierra Adentro");
  assert.equal(threat.seen, undefined);
  assert.equal(threat.nation, undefined);
  assert.equal(threat.fy, sanLuis[1] + 12);
  // They get there while nobody is awake, however long this machine takes.
  await world.close();
  await write([["UPDATE march SET arrive=? WHERE id=7", [Date.now()]]]);
  const { play } = await alive({ DOMINIOS_PRISA: "1000" });
  const after = await until(play, (s) => last(s, "batalla"), 40);
  assert.equal(last(after, "batalla").raid, true);
  assert.equal(last(after, "batalla").won, true);
  assert.equal(after.robos.length, 0);
}

async function truce(t) {
  // Next to the frontier, and settlers on their way to somebody else's land.
  const now = Date.now();
  const theirs = place(-65.6, -34.2, (x, y) => rule(90, x, y) === RANQUELES);
  const { alive } = await past(t, {
    factions: [LITORAL],
    rows: [
      town(1, 0, sanLuis, { levels: [20, 10, 10, 10, 10, 9, 6, 3, 0, 0] }),
      [
        "march",
        {
          arrive: now + 1500,
          depart: now - 60_000,
          fx: sanLuis[0],
          fy: sanLuis[1],
          hero: 0,
          id: 9,
          kind: "fundar",
          loot: [0, 0, 0, 0],
          name: "Los que ya iban",
          origin: 1,
          owner: "persona-0",
          play: 0,
          troops: [0, 0, 0, 0],
          x: theirs[0],
          y: theirs[1],
        },
      ],
    ],
    world: WORLD,
  });
  const { play } = await alive({
    DOMINIOS_PRISA: "3000",
    DOMINIOS_SUERTE: "11",
  });
  // The turn of the raid is for smugglers, or for somebody in peace.
  await until(play, (s) => last(s, "trato") ?? last(s, "visita"));
  const state = await until(play, (s) => last(s, "fundar"));
  assert.equal(state.threats.length, 0, "Nobody raids on the first day");
  assert.equal(last(state, "malon"), undefined);
  assert.equal(last(state, "agravio"), undefined);
  // A visit from their rivals may cost a point, but the town is no offence.
  assert.ok(
    people(state, RANQUELES).value >
      rule(95, RANQUELES, LITORAL) + rule(97, 6) / 2
  );
}
