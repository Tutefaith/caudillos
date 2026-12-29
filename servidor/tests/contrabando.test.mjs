import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

// Smugglers deal with whoever rules a town. If it changes hands they are gone,
// and nobody hears about a deal with a town that is not theirs.

const WORLD = "virreinato-2";
const HOUR = 3_600_000;
const PARANA = 3;
const rule = await rules();
const LEVELS = [8, 3, 3, 3, 3, 9, 6, 3, 0, 0];
const at = [rule(22, PARANA, 0), rule(22, PARANA, 1)];
/** A free cell next to the city. */
function beside([cx, cy]) {
  for (let y = cy - 4; y <= cy + 4; y++) {
    for (let x = cx - 4; x <= cx + 4; x++) {
      if (rule(24, x, y) && !rule(14, x, y) && !rule(90, x, y)) {
        return [x, y];
      }
    }
  }
}
function away() {
  for (let y = 100; y < 190; y++) {
    for (let x = 60; x < 160; x++) {
      const far = Math.hypot(x - at[0], y - at[1]) > 12;
      if (far && rule(24, x, y) && !rule(90, x, y)) {
        return [x, y];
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
    troops: [0, 0, 0, 0],
    x,
    y,
    ...more,
  },
];
const deal = (where) => [
  "INSERT INTO happening (kind,owner,town,province,x,y,level,terms,since,until) VALUES ('trato','persona-0',?,1,?,?,1,'[0,100,1,50]',?,?)",
  [where, at[0] + 3, at[1] + 3, Date.now(), Date.now() + 20 * HOUR],
];

test("Smugglers leave with whoever ruled the town", async (t) => {
  const { alive, write } = await past(t, {
    factions: [2, 3],
    rows: [
      town(1, 0, away()),
      town(2, 0, at, { city: PARANA }),
      town(3, 1, beside(at), { troops: [40, 25, 25, 0] }),
    ],
    world: WORLD,
  });
  let world = await alive();
  await world.play(0, { op: "estado" });
  await world.close();
  await write([deal(2)]);

  world = await alive({ DOMINIOS_PRISA: "6000" });
  let { data } = await world.play(0, { op: "estado" });
  assert.deepEqual(
    data.deals.map((d) => d.town),
    [2]
  );
  const { data: marching, status } = await world.play(1, {
    hero: false,
    kind: "ataque",
    op: "marchar",
    town: 3,
    troops: [40, 25, 25],
    x: at[0],
    y: at[1],
  });
  assert.equal(status, 200, marching.error);
  for (const end = Date.now() + 25_000; data.towns.length > 1; ) {
    assert.ok(Date.now() < end, "The city was not taken");
    await new Promise((resolve) => setTimeout(resolve, 60));
    ({ data } = await world.play(0, { op: "estado" }));
  }
  assert.deepEqual(data.deals, []);
  const kept = await world.ask("respaldo");
  const { happening } = kept.data.tables ?? kept.data;
  assert.deepEqual(
    happening.filter((h) => h.kind === "trato" && h.town === 2),
    []
  );
  await world.close();

  // Those that were left behind before are not told either.
  await write([deal(2), ["DELETE FROM happening WHERE town<>2", []]]);
  world = await alive();
  ({ data } = await world.play(0, { op: "estado" }));
  assert.deepEqual(
    data.towns.map((o) => o.id),
    [1]
  );
  assert.deepEqual(data.deals, []);
});
