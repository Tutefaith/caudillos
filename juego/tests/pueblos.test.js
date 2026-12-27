import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { Game, rulebook } from "../src/game.js";
import {
  aside,
  course,
  HOMES,
  isRaid,
  NATIONS,
  raid,
  sighting,
  territories,
  They,
  they,
  WITHIN,
} from "../src/naciones.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);

test("Cada nación de las reglas tiene nombre, texto y casa", () => {
  assert.equal(NATIONS.length - 1, rule(91, 0));
  for (let n = 1; n < NATIONS.length; n++) {
    const { name, self, land, camp, text, war } = NATIONS[n];
    for (const said of [name, self, land, camp, text]) assert(said, name);
    // Two honest sentences, and why they raid only for those who do.
    assert.equal(!!war, rule(94, n, 0) === 2, name);
    assert(HOMES[rule(94, n, 3)], name);
    assert.doesNotMatch(text + war + self, /salvaj|infiel|\bindios?\b|—/i);
  }
  for (const home of HOMES)
    assert(
      existsSync(new URL(`../art/pueblos/${home}.webp`, import.meta.url)),
      home,
    );
});
test("El nombre de cada nación cae en su tierra", () => {
  const lands = territories(rule);
  assert.equal(lands.length, NATIONS.length - 1);
  for (const { id, corners, x, y } of lands) {
    assert(corners.length > 2);
    assert.equal(rule(90, Math.floor(x), Math.floor(y)), id, NATIONS[id].name);
  }
  // Those who live inside the provinces are inside them.
  for (const [name, x, y, provinces] of WITHIN)
    assert(provinces.includes(rule(13, x, y) % 32), name);
});
test("El aviso dice quién los vio, dónde y hace cuánto", () => {
  const town = { name: "Río Cuarto", x: 80, y: 170 },
    now = 1e12;
  const told = (seen) => sighting({ seen }, town, now);
  assert.equal(sighting({}, town, now), "");
  assert.match(told(null), /nadie tuyo los vio/);
  const at = now - 10_000,
    far = { x: 80, y: 190, at };
  assert.equal(
    told({ ...far, by: { kind: "mangrullo", name: "Mangrullo del Sauce" } }),
    "Los vieron desde Mangrullo del Sauce ahora, 20 leguas al sur de Río Cuarto.",
  );
  assert.match(
    told({ ...far, by: { kind: "aliado", name: "2" } }),
    /^Te avisa la gente de Salinas Grandes/,
  );
  assert.match(
    told({ ...far, by: { kind: "aliado", name: "3" } }),
    /^Te avisan los pampas/,
  );
  assert.match(
    told({ ...far, y: 171, by: { kind: "puesto", name: "<b>" } }),
    /&lt;b&gt;.*a las puertas/,
  );
  assert.equal(course(town, { x: 60, y: 150 }), "noroeste");
});
test("Se habla de ellos con su nombre", () => {
  assert.equal(they(13), "los ava guaraní");
  assert.equal(They(2), "La gente de Salinas Grandes");
  assert(isRaid("Malón ranquel") && !isRaid("Bandoleros"));
  assert.equal(raid("Malón de Salinas Grandes"), "el malón de Salinas Grandes");
});

test("Saber qué bando es un malón no toca la memoria de la batalla", () => {
  const setup = [1, 3, 0, 0, 9, 5, 8, 0, 0, 0, 9, 0, 16, ...Array(11).fill(0)];
  const match = Game.battle(engine, setup, 0);
  const before = match.w.slice();
  // Both browsers compare their memories: a mark for the drawing stays out.
  match.warriors = 1;
  assert.equal(match.warriors, 1);
  assert.deepEqual(match.w, before);
});

test("The name of a nation is not written over that of a province", () => {
  const signed = [[100, 200, 300, 30]];
  assert.deepEqual(aside(signed, [400, 200], [60, 20]), [400, 200]);
  assert.deepEqual(aside(signed, [200, 260], [60, 20]), [200, 260]);
  assert.deepEqual(aside(signed, [200, 195], [60, 20]), [200, 175]);
  assert.deepEqual(aside(signed, [200, 205], [60, 20]), [200, 225]);
});
