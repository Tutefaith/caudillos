import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import {
  JESUITS,
  MISSIONS,
  phase,
  STANCES,
  standing,
} from "../src/misiones.js";
import { CHURCH, pieces, SITES, spot, stage } from "../src/plano.js";
import { Life } from "../src/vida.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const levels = (n) => new Array(17).fill(n);
const temple = (list) => list.find((p) => /iglesia|capilla/.test(p.name));

test("Cada misión de las reglas tiene nombre y texto", () => {
  assert.equal(MISSIONS.length - 1, rule(140, 0));
  for (const { name, short, who, text } of MISSIONS.slice(1)) {
    for (const said of [name, short, who, text]) assert(said, name);
    assert(short.length <= 18, `${short} no entra en el mapa`);
    assert.doesNotMatch(
      who + text,
      /salvaj|infiel|\bindios?\b|evangeliz|civiliz|mano de obra|—/i,
    );
  }
  for (const view of ["mision", "ruinas"])
    assert(
      existsSync(new URL(`../art/pueblos/${view}.webp`, import.meta.url)),
      view,
    );
});
test("El trato tiene un nombre para cada tramo", () => {
  const said = new Set();
  for (let v = 0; v <= 100; v++) said.add(STANCES[rule(143, v)]);
  assert.deepEqual([...said], STANCES);
  assert.equal(STANCES[rule(143, rule(145))], "Cordial");
});
test("Los jesuitas vuelven en 1836 y se van en 1843", () => {
  const when = (year, month) => JESUITS[rule(152, year * 12 + month - 1)];
  assert.match(when(1810, 5), /expulsó en 1767/);
  assert.match(when(1836, 7), /expulsó en 1767/);
  assert.match(when(1836, 8), /volvieron seis jesuitas/);
  assert.match(when(1842, 12), /volvieron seis jesuitas/);
  assert.match(when(1843, 1), /los echó/);
});
test("La ficha de la ciudad dice de quién son las capillas", () => {
  assert.deepEqual(standing([0, 0, 0, 0, 0]), { list: [], first: -1 });
  assert.deepEqual(standing([0, 2, 0, 5, 0]), {
    list: [
      { n: 5, faction: 3 },
      { n: 2, faction: 1 },
    ],
    first: 3,
  });
  // With as many as somebody else nobody leads.
  assert.equal(standing([1, 0, 1]).first, -1);
  assert.equal(standing().first, -1);
});
test("La capilla está en obra hasta que llega su hora", () => {
  assert.equal(phase(undefined, 10), 0);
  assert.equal(phase({ done: 20 }, 10), 1);
  assert.equal(phase({ done: 10 }, 10), 2);
});
test("Con la parcela crece la iglesia del pueblo y nada se pisa", () => {
  for (const map of [0, 1, 2, 3])
    for (const n of [0, 1, 3, 5, 7, 10]) {
      const all = levels(n),
        s = stage(all),
        [none, works, up] = [0, 1, 2].map((c) =>
          pieces(map, all, undefined, c),
        );
      // Without a chapel everything is as it was.
      assert.deepEqual(none, pieces(map, all));
      assert.equal(
        temple(none)?.name,
        [, , "capilla"][s] ?? (s > 2 ? "iglesia" : undefined),
      );
      assert.equal(works.filter((p) => p.name === "obra").length, 1);
      assert.equal(temple(works)?.name, temple(none)?.name);
      assert.equal(temple(up).name, s < 2 ? "capilla" : "iglesia");
      assert(up.length > none.length || s < 2, `etapa ${s}`);
      assert(!up.some((p) => p.name === "obra"));
      // What is new keeps away from everything else.
      const fresh = [...works, ...up].filter(
        (p) => !none.some((o) => o.name === p.name && o.x === p.x),
      );
      for (const p of fresh) {
        const [list] = [works, up].filter((l) => l.includes(p));
        for (const o of list)
          if (o !== p && !/pasto|seco|ropa/.test(o.name))
            assert(
              Math.hypot(o.x - p.x, o.z - p.z) > (o.r + p.r) * 0.85,
              `${p.name} pisa ${o.name} en la etapa ${s}`,
            );
        for (const [x, z] of SITES.filter(Boolean))
          assert(Math.hypot(x - p.x, z - p.z) > p.r + 1.5, p.name);
      }
      const { x, z } = temple(up);
      assert(Math.hypot(x - CHURCH[0], z - CHURCH[1]) < 0.5);
    }
  assert.deepEqual(CHURCH, spot(-6.6, 5.8));
});
test("Hay gente en la obra y un cura cuando está lista", () => {
  const life = (chapel) =>
    new Life({
      id: 3,
      map: 1,
      levels: levels(1),
      troops: [0, 0, 0],
      hero: false,
      tint: [1, 1, 1],
      busy: [],
      solid: [],
      chapel,
    });
  const count = (l, kind) => l.agents.filter((a) => a.kind === kind).length;
  const [none, works, up] = [0, 1, 2].map(life);
  assert.equal(count(none, "cura"), 0);
  assert.equal(none.church, undefined);
  assert.equal(count(works, "peon"), count(none, "peon") + 3);
  assert.equal(count(up, "cura"), 1);
  assert(up.church);
});
