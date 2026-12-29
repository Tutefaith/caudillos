import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLACES } from "../../reglas/lugares.js";
import { census, grow } from "../src/barrio.js";
import { Game, rulebook } from "../src/game.js";
import { intent } from "../src/orders.js";
import { FIRST_LAND, MOAT, SITES } from "../src/plano.js";
import { land } from "../src/shore.js";
import { Life } from "../src/vida.js";
import {
  depth,
  digging,
  gates,
  inBattle,
  inTheWay,
  ring,
  rubble,
  STAKES,
  stakes,
  tallAt,
  trench,
  worksAt,
  worksPanel,
} from "../src/zanja.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const MAPS = [0, 1, 2, 3];
const battle = (map, moat, foes = [12, 6, 4]) => {
  const setup = [
    ...[30 + map, 2, 0, 0, 12, 6, 4, 3, 0, 0, ...foes, 1],
    ...new Array(33).fill(0),
  ];
  setup.fill(5, 14, 24);
  setup[46] = moat;
  return Game.battle(engine, setup, 0);
};
const fences = (g) => g.all(1).filter((i) => g.w[i] === STAKES);
const place = (map, level, people = 300, o = {}) => {
  const levels = PLACES.map((p, n) => (n === MOAT ? level : 5));
  return new Life({
    ...{ id: 7, map, rule, levels, lots: FIRST_LAND, troops: [8, 4, 2] },
    ...{ hero: true, tint: [1, 1, 1], busy: [], solid: [] },
    crowd: census({ people }),
    ...o,
  });
};
const apart = ([a, b], [c, d]) => Math.hypot(a - c, b - d);

test("Las batallas de antes, y las de pueblos sin zanja, no tienen nada", () => {
  for (const map of MAPS) {
    const g = battle(map, 0);
    assert.equal(g.works, 0);
    assert.deepEqual(fences(g), []);
  }
});
test("La zanja y las estacas se dibujan donde dicen las reglas", () => {
  const sides = inBattle(rule);
  assert.equal(sides.length, rule(374));
  assert.equal(gates(sides).length, 3);
  assert.deepEqual(sides, inBattle(rule), "siempre las mismas");
  for (const map of MAPS) {
    const low = battle(map, rule(370) - 1),
      high = battle(map, 7);
    assert.equal(low.works, rule(370) - 1);
    assert.deepEqual(fences(low), []);
    const list = fences(high);
    assert.equal(
      list.length,
      ring(rule).reduce((n, _, k) => n + rule(373, k, 4), 0),
    );
    // Each stretch is on one of the sides that are no gate.
    for (const i of list) {
      const at = [high.w[i + 2], high.w[i + 3]];
      assert(
        sides.some(({ a, b, gate }) => {
          const far = apart(a, at) + apart(at, b) - apart(a, b);
          return !gate && far < 0.02;
        }),
        `${map}: ${at}`,
      );
    }
  }
});
test("Quien baja a la zanja se ve más abajo, y solo ahí", () => {
  const pieces = trench(inBattle(rule)),
    deep = depth(pieces),
    far = digging(pieces),
    [from, to] = [rule(375, 0, 0), rule(375, 0, 1)];
  for (const { a, b, out } of pieces) {
    const at = (d) => [
      (a[0] + b[0]) / 2 + out[0] * d,
      (a[1] + b[1]) / 2 + out[1] * d,
    ];
    assert(deep(...at((from + to) / 2)) > 0.1);
    assert(far(...at((from + to) / 2)) < 0.3);
    assert.equal(deep(...at(-1)), 0);
    assert.equal(deep(...at(to + 1)), 0);
  }
  for (const [a, b] of gates(inBattle(rule)))
    assert.equal(deep((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), 0);
});
test("Las estacas van una al lado de la otra y son siempre las mismas", () => {
  const [a, b] = [
      [2, 3],
      [6, 6],
    ],
    row = stakes(a, b, tallAt(4));
  assert.deepEqual(row, stakes(a, b, tallAt(4)));
  assert(tallAt(10) > tallAt(4));
  for (let n = 1; n < row.length; n++) {
    const gap = apart([row[n].x, row[n].z], [row[n - 1].x, row[n - 1].z]);
    assert(gap > 0.1 && gap < 0.45, `${gap}`);
  }
  for (const p of rubble(a, b)) assert(/^caida[123]$/.test(p.name));
});
test("En el pueblo rodean las casas, sin taparlas, en los cuatro terrenos", () => {
  for (const map of MAPS)
    for (const people of [40, 300, 800]) {
      assert.equal(place(map, 0, people).fort, null);
      const ditch = place(map, 1, people),
        fort = place(map, 10, people);
      assert.deepEqual(ditch.fort.posts, []);
      assert(ditch.fort.ditch.length > 30, `${map}`);
      assert(fort.fort.posts.length > 200, `${map}`);
      for (const p of fort.fort.posts) {
        assert(land(map, p.x, Math.min(p.z, 30)), `${map}: en el agua`);
        for (const h of fort.houses)
          assert(apart([p.x, p.z], [h.x, h.z]) > h.r * 0.7, `${map}`);
      }
      // One gets in and out, at least by the street that goes to the country.
      for (const [a, b] of fort.fort.gates) assert(apart(a, b) < 5);
      assert(fort.fort.gates.some(([a]) => a[1] < 0));
    }
});
test("Al hacerla no se pierde ninguna casa: las del borde se mudan", () => {
  for (const map of MAPS) {
    const free = grow(map, 7, { built: 30, lived: 30 }, 2),
      shut = grow(
        map,
        7,
        { built: 30, lived: 30 },
        2,
        (p) => inTheWay(p.x, p.z) < p.r,
      );
    assert.equal(shut.houses.length, free.houses.length);
    assert(shut.houses.every((h) => inTheWay(h.x, h.z) >= h.r * 0.8));
  }
});
test("Se toca en cualquier parte y tiene su lugar", () => {
  assert(SITES[MOAT] && PLACES[MOAT]);
  assert(inTheWay(-20, 34) < 0 && inTheWay(-3, 20) < 0);
  assert(inTheWay(...SITES[0]) > 5);
});
test("El panel dice lo que hacen con los números de las reglas", () => {
  assert.equal(worksAt(rule, 0), "Sin zanja");
  assert.match(worksAt(rule, 1), /a pie y un \d+ % a caballo$/);
  assert.match(worksAt(rule, 4), /tapa un \d+ % .* aguanta \d+$/);
  assert.match(worksPanel(rule, 0), /Desde el nivel 4/);
  assert.match(worksPanel(rule, 10), /rinde cerca de un \d+ % más/);
  for (let l = 0; l <= 10; l++)
    assert(!/NaN|undefined|\.\d/.test(worksAt(rule, l) + worksPanel(rule, l)));
});
test("A un tramo ajeno se le abre una brecha", () => {
  const g = battle(1, 5, [1, 0, 0]),
    { w } = g,
    // The one in front of those who come.
    [i] = fences(g).sort((a, b) => w[a + 2] - w[a + 3] - (w[b + 2] - w[b + 3])),
    men = g.all(0).filter((n) => w[n] < 5);
  assert.equal(intent(g, men, i, 0, 0).label, "Abrir brecha · Palo a pique");
  g.act([[2, men, i, 0, 0, 0]]);
  for (let n = 0; n < 4000 && g.w[i + 4] === g.w[i + 5] && !g.over; n++)
    g.step();
  assert(g.w[i + 4] < g.w[i + 5], "la hachan");
});
