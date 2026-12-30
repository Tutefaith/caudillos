import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game, battleground, maps, rulebook } from "../src/game.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const RIVER = 0,
  OLD = 30;
/** Two people who lead, with nobody near: the first field is for walking. */
const quiet = (ground) => {
  const setup = new Array(53).fill(0);
  setup.splice(0, 13, ground, 2, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 0);
  const g = Game.battle(engine, setup, 0);
  g.issue(0, [8]);
  g.issue(1, [8]);
  g.all().forEach((i, n) => {
    const s = n ? 1 : -1;
    Object.assign(g.w, { [i + 2]: s * 38, [i + 3]: s * -30, [i + 12]: 3 });
    Object.assign(g.w, { [i + 8]: s * 38, [i + 9]: s * -30 });
  });
  return g;
};
/** Whether one of a kind gets from a place to another before 100 seconds. */
const crosses = (ground, kind, from, to, mark = 0) => {
  const g = quiet(ground),
    i = g.cmd(0, kind, 0, ...from);
  g.w[i + 12] = 3;
  g.w[i + 11] = mark;
  // Allies turn back once they are few. These never are.
  g.w[8186] = -1;
  g.issue(0, [2, [i], 0, 0, ...to]);
  for (let n = 0; n < 2000 && g.w[i + 22]; n++) g.step();
  return Math.hypot(g.w[i + 2] - to[0], g.w[i + 3] - to[1]) < 1;
};
// From one bank to the other, by both bridges and from both sides.
const WAYS = [-24, -18, -11, -7, 0, 7, 11, 18, 24].flatMap((z, n) =>
  [-1, 1].map((s) => [
    [s * 9, z],
    [s * -(12 + n), ((n * 17) % 48) - 24],
  ]),
);
const caught = (ground, kind, mark) =>
  WAYS.filter(([from, to]) => !crosses(ground, kind, from, to, mark));

test("En el campo con río, un cañón ya no queda trabado en la orilla", () => {
  assert(caught(OLD + RIVER, 3.5).length > 0, "antes se trababa");
  assert.deepEqual(caught(battleground(rule, RIVER), 3.5), []);
});
test("Tampoco los demás, a pie, montados o aliados", () => {
  for (const [kind, mark] of [
    [2, 0],
    [3, 0],
    [4, 0],
    [4, -2],
    [4, -3],
  ])
    assert.deepEqual(
      caught(battleground(rule, RIVER), kind, mark),
      [],
      `${kind} ${mark}`,
    );
});
test("Solo cambian las batallas nuevas con río", () => {
  assert.deepEqual(
    maps.map((_, map) => battleground(rule, map)),
    [510, 391, 352, 353],
  );
  // The ones of the world too, whatever else their cell has.
  let rivers = 0;
  for (let x = 0; x < 228; x += 3)
    for (let y = 0; y < 248; y += 3) {
      const ground = rule(361, x, y);
      const loose = Math.floor(ground / 160) % 2 === 1;
      assert.equal(loose, ground % 10 === RIVER);
      if (loose) rivers++;
    }
  assert(rivers > 0);
});
test("Una partida guardada conserva las reglas con las que empezó", () => {
  for (const ground of [OLD, battleground(rule, RIVER)]) {
    const g = new Game(engine, 0, ground, 1, 1),
      ai = { aiTime: g.aiTime, raid: g.raid, round: g.round },
      data = [...g.w],
      same = Game.restore(engine, { civ: 0, map: 0, enemy: 1, data, ai });
    assert.equal(same.w[28], ground + 1);
    assert.equal(same.fingerprint(), g.fingerprint());
  }
});
