import assert from "node:assert/strict";
import test from "node:test";
import { past, rules } from "./past.mjs";

const rule = await rules();
const [COLS, ROWS] = [rule(23, 0), rule(23, 1)];
const landOf = (x, y) => rule(13, x, y) % 32;
const ENTRE_RIOS = 3;
const NO_ROOM = /No queda lugar en esa provincia/;
const apart = (a, land) =>
  Math.hypot(a.x - rule(22, land, 0), a.y - rule(22, land, 1));

/** Towns until no other fits in a province. */
function crowd(land) {
  const rows = [];
  const taken = new Set();
  for (let cell = 0; cell < COLS * ROWS; cell++) {
    const [x, y] = [cell % COLS, Math.floor(cell / COLS)];
    if (landOf(x, y) !== land || taken.has(cell) || !rule(24, x, y)) {
      continue;
    }
    for (let n = 0; n < 9; n++) {
      taken.add(cell + (Math.floor(n / 3) - 1) * COLS + (n % 3) - 1);
    }
    rows.push([
      "town",
      {
        at: Date.now(),
        city: 0,
        id: rows.length + 1,
        levels: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        name: `Posta ${rows.length}`,
        owner: "persona-0",
        res: [500, 500, 500, 500],
        rest: 0,
        troops: [0, 0, 0, 0],
        x,
        y,
      },
    ]);
  }
  assert.ok(rows.length > 9, `Only ${rows.length} fit`);
  return rows;
}

test("A full province offers the closest place of another one", async (t) => {
  const { alive } = await past(t, {
    factions: [2, 2, 2],
    rows: crowd(ENTRE_RIOS),
    world: "virreinato-2",
  });
  const world = await alive();
  const found = async (n, more) => {
    const { data, status } = await world.play(n, {
      name: "Posta",
      op: "fundacion",
      ...more,
    });
    return { ...data, status };
  };
  const look = await world.play(1, { mapa: true, op: "estado" });
  const { full } = look.data.map;
  assert.deepEqual(Object.keys(full), [String(ENTRE_RIOS)]);
  const near = full[ENTRE_RIOS];
  assert.ok(near > 0 && near < 24 && near !== ENTRE_RIOS);
  // Nobody is taken elsewhere without having agreed to it.
  for (const more of [{}, { vecina: ENTRE_RIOS }, { vecina: 30 }]) {
    const no = await found(1, { province: ENTRE_RIOS, ...more });
    assert.equal(no.status, 409);
    assert.match(no.error, NO_ROOM);
  }
  const yes = await found(1, { province: ENTRE_RIOS, vecina: near });
  assert.equal(yes.status, 200, yes.error);
  const [town] = yes.towns;
  assert.equal(landOf(town.x, town.y), near);
  assert.ok(apart(town, ENTRE_RIOS) < apart(town, near) + 30);
  // With room in the province they chose, that is where they go.
  const own = await found(2, { province: 5, vecina: near });
  assert.equal(landOf(own.towns[0].x, own.towns[0].y), 5);
  // Whoever already lives somewhere does not need to know.
  const later = await world.play(1, { mapa: true, op: "estado" });
  assert.equal(later.data.map.full, undefined);
  await world.close();
});
