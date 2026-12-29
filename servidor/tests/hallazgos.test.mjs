import assert from "node:assert/strict";
import test from "node:test";
import { open, row, town } from "./niebla.mjs";
import { rules } from "./past.mjs";

const rule = await rules();
const HOUR = 3_600_000;
/** What the map never shows about somebody else. */
const SECRETS = /troops|levels|res"/;
const EVERYTHING = "UPDATE player SET shield=0";
const levels = (n) =>
  `UPDATE town SET levels='${JSON.stringify([3, n, 2, 2, 2, 0, 0, 0, 0, 3])}' WHERE id=2`;
/** What is known gets older, as if hours had gone by. */
const later = (cell) => [
  "UPDATE known SET data=json_set(data, ?1, json_extract(data, ?1)-?2) WHERE owner='persona-0'",
  [`$.towns."${cell}".at`, HOUR],
];
const tales = (state) => state.reports.filter((r) => r.kind === "hallazgo");

/** Two towns, and somebody who sends a chasqui from the first one. */
async function road(t, far, more = []) {
  const [a, b] = row(0, far);
  const { ask, edit, look, wait } = await open(t, {
    factions: [2, 3, 4],
    haste: 3000,
    riders: 3,
    rows: [town(1, 0, a), town(2, 1, b), ...more],
  });
  await edit(["DELETE FROM known", EVERYTHING]);
  /** Goes, comes back, and gives the new reports about what he found. */
  const ride = async (order = {}) => {
    const before = new Set(tales(await look(0)).map((r) => r.id));
    await ask(0, { op: "chasqui", town: 1, x: b[0], y: b[1], ...order });
    const state = await wait(0, (s) => !s.marches.length);
    return tales(state).filter((r) => !before.has(r.id));
  };
  return { a, ask, b, edit, look, ride, wait };
}

test("A chasqui tells once what nobody knew", async (t) => {
  const { b, edit, look, ride } = await road(t, 25);
  const [first, ...rest] = await ride();
  assert.deepEqual(rest, [], "a single report");
  assert.equal(first.place, "Pueblo 2");
  assert.equal(first.seen, 0);
  const found = first.lista.find((f) => f.what === "pueblo");
  assert.deepEqual(found, {
    city: 0,
    faction: 3,
    how: "nuevo",
    name: "Pueblo 2",
    user: "Persona1",
    what: "pueblo",
    x: b[0],
    y: b[1],
  });
  // Nothing that the map does not show: neither soldiers nor goods.
  assert.ok(!SECRETS.test(JSON.stringify(first)));

  await edit([later(b)]);
  assert.deepEqual(await ride(), [], "it is the same as before");
  await edit([later(b), levels(4)]);
  assert.deepEqual(await ride(), [], "a little more cannot be seen from afar");

  const changes = [
    [levels(20), "crecio"],
    [levels(1), "achico"],
    ["UPDATE town SET owner='persona-2' WHERE id=2", "otro"],
    ["DELETE FROM town WHERE id=2", "falta"],
  ];
  for (const [change, how] of changes) {
    await edit([later(b), change]);
    const [tale] = await ride();
    assert.deepEqual(
      tale?.lista.map((f) => f.how),
      [how]
    );
  }
  assert.equal(tales(await look(0)).length, 5);
});

test("Only those who were sent to look have something to tell", async (t) => {
  const { a, ask, b, edit, ride, wait } = await road(t, 25);
  // Spies have a report of their own.
  await ride();
  assert.deepEqual(await ride({ modo: "espiar" }), []);
  // Soldiers send one of them with the news, and he only changes the map.
  await edit(["DELETE FROM known", "DELETE FROM report"]);
  await ask(0, {
    hero: false,
    kind: "ataque",
    op: "marchar",
    play: false,
    town: 1,
    troops: [5, 0, 0],
    x: b[0],
    y: b[1],
  }).catch(() => undefined);
  const state = await wait(0, (s) => !s.marches.length);
  assert.deepEqual(tales(state), []);
  assert.ok(a);
});

test("The mail tells only what changed, and what is in sight is no news", async (t) => {
  const { ask, b, edit, look, ride, wait } = await road(t, 25);
  await ask(0, { correo: true, op: "chasqui", town: 1, x: b[0], y: b[1] });
  let state = await wait(0, (s) => tales(s).length > 0);
  const [mail] = state.marches;
  state = await wait(0, (s) => s.marches[0]?.id > mail.id + 1);
  assert.equal(tales(state).length, 1, "two more trips and nothing to tell");
  await ask(0, { march: state.marches[0].id, op: "volver" });
  await wait(0, (s) => !s.marches.length);
  // A mangrullo there would see it all the time.
  await edit([
    "DELETE FROM known",
    "DELETE FROM report",
    [
      "INSERT INTO post (owner,kind,x,y,name,town,troops,food,at,due,warned,refill) VALUES ('persona-0',1,?,?,'El Alto',1,'[5,0,0,0]',50000,?,?,0,0)",
      [b[0], b[1] + 3, Date.now(), Date.now() + 1000 * HOUR],
    ],
  ]);
  const [tale] = await ride();
  assert.ok(!tale?.lista.some((f) => f.name === "Pueblo 2"));
  assert.ok(await look(0));
});

test("They never fill the reports", async (t) => {
  const { b, edit, look, ride } = await road(t, 25);
  const old = (n) => [
    "INSERT INTO report (owner,at,data,seen) VALUES ('persona-0',?,?,1)",
    [n, JSON.stringify({ kind: n % 2 ? "hallazgo" : "lluvia", lista: [] })],
  ];
  await edit([
    "DELETE FROM report",
    ...Array.from({ length: 30 }, (_, n) => old(n)),
  ]);
  const [tale] = await ride();
  assert.ok(tale.lista.length <= 8);
  const { reports } = await look(0);
  assert.equal(tales({ reports }).length, 8);
  assert.equal(reports.filter((r) => r.kind === "lluvia").length, 15);
  assert.ok(b && rule(53, 3) > 0);
});
