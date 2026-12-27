import { test } from "node:test";
import assert from "node:assert/strict";
import { battlePace, budgetOf, keptLevel, townPace } from "../src/ritmo.js";

const at = (level, more = {}) =>
  townPace({ level, busy: false, lively: true, idle: 0, ...more });
/** Pictures per second that a screen gives with that limit. */
const shown = (pace, hertz) =>
  hertz / Math.ceil((pace - 0.01) / (1000 / hertz));

test("El pueblo descansa si nadie toca nada y despierta enseguida", () => {
  for (const level of [0, 1, 2]) {
    assert.equal(Math.round(shown(at(level, { idle: 21_000 }), 60)), 10);
    assert(at(level, { idle: 21_000, busy: true }) <= 45);
  }
  assert.equal(shown(at(0), 60), 60);
  assert.equal(shown(at(0, { idle: 19_000 }), 60), 60);
  assert.equal(shown(at(0, { idle: 19_000, lively: false }), 60), 30);
});
test("Cada nivel pinta menos que el anterior", () => {
  const hertz = [60, 75, 120, 144];
  for (const h of hertz) {
    const town = [0, 1, 2].map((l) => shown(at(l), h)),
      battle = [0, 1, 2].map((l) => shown(battlePace(l, false), h));
    for (const list of [town, battle])
      assert(list[0] > list[1] && list[1] > list[2], `${h} Hz: ${list}`);
  }
  assert.equal(Math.round(shown(at(2), 60)), 10);
  assert.equal(Math.round(shown(battlePace(2), 60)), 20);
});
test("El ritmo elegido nunca parece un equipo lento", () => {
  for (const pace of [5, 10.5, 26, 45, 95])
    assert(1000 / shown(pace, 60) < budgetOf(pace) * 1.1, String(pace));
});
test("Recuerda lo elegido, y lo automático solo una semana", () => {
  const now = 1.8e12;
  assert.deepEqual(keptLevel("", now), { level: 0, chosen: false });
  assert.deepEqual(keptLevel("0", now), { level: 0, chosen: true });
  assert.deepEqual(keptLevel("1", now), { level: 1, chosen: true });
  assert.deepEqual(keptLevel("2", now), { level: 2, chosen: true });
  assert.equal(keptLevel(`auto:${now - 864e5}`, now).level, 1);
  assert.equal(keptLevel(`auto:${now - 8 * 864e5}`, now).level, 0);
});
