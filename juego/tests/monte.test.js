import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game, battleground, maps, rulebook } from "../src/game.js";
import { COLS, ROWS, Veil, lift } from "../src/bruma.js";
import { Glade, SCREEN, plantWoods } from "../src/monte.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const setup = (ground, mine = [6, 4, 0], foes = [6, 6, 0]) => [
  ...[ground, 2, 0, 0, ...mine, 2, 0, 0, ...foes, 0],
  ...new Array(10).fill(0),
];
const WOODS = 70,
  CLEAR = 30;
const fields = maps.map((_, map) => Game.battle(engine, setup(WOODS + map), 0));
const put = (g, i, x, z) => Object.assign(g.w, { [i + 2]: x, [i + 3]: z });
/** Trees one by one, and grass, all over the field. */
const country = () => {
  const props = [];
  for (let x = -38; x < 39; x += 3)
    for (let z = -30; z < 31; z += 3)
      props.push(
        { name: "arbol1", x, z, flat: false, low: false },
        { name: "pasto1", x, z, flat: false, low: true },
        { name: "tierra1", x, z, flat: true, low: false },
      );
  return props;
};

test("La pantalla sabe hasta dónde se ve entre los árboles", () => {
  assert.equal(SCREEN, rule(362));
});
test("Los montes que se dibujan son los de las reglas, iguales para los dos", () => {
  for (const g of fields) {
    const { woods } = g;
    assert(woods.length >= 8);
    for (let x = -38.9; x < 39; x += 0.9)
      for (let z = -30.9; z < 31; z += 0.9) {
        const inside = woods.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
        assert.equal(g.wood(x, z), inside, `${g.map}: ${x} ${z}`);
        assert.equal(g.wood(-x, -z), inside);
      }
  }
});
test("Las batallas de antes y las de la pampa siguen sin monte", () => {
  for (let map = 0; map < maps.length; map++)
    for (const ground of [map, map + 10, CLEAR + map]) {
      const g = Game.battle(engine, setup(ground), 0),
        props = country();
      assert.deepEqual(g.woods, []);
      assert(!g.wood(31, -1.5));
      assert.equal(plantWoods(props, g), props);
      assert.equal(new Veil(g).trees, null);
    }
});
test("En los duelos y la práctica hay monte solo en el Litoral", () => {
  assert.deepEqual(
    maps.map((_, map) => Math.floor(battleground(rule, map) / 40) % 2 === 1),
    maps.map((m) => m === maps[1]),
  );
});
test("El monte no se confunde con los árboles sueltos", () => {
  for (const g of fields) {
    const props = country(),
      far = (p) =>
        Math.min(
          ...g.woods.map(([a, b, r]) => Math.hypot(p.x - a, p.z - b) - r),
        ),
      out = plantWoods(props, g),
      trees = out.filter((p) => p.wood && p.name.startsWith("arbol")),
      loose = out.filter((p) => !p.wood && p.name === "arbol1");
    // Nothing of the country is touched away from them.
    for (const p of props) if (p.flat || far(p) > 1.8) assert(out.includes(p));
    assert(loose.every((p) => far(p) > 1.7));
    assert(trees.every((p) => far(p) < 0));
    // They are close together: one never sees a hole of three paces.
    for (const [a, b, r] of g.woods)
      for (let turn = 0; turn < 6.28; turn += 0.5) {
        const x = a + Math.cos(turn) * r * 0.6,
          z = b + Math.sin(turn) * r * 0.6;
        assert(trees.some((p) => Math.hypot(p.x - x, p.z - z) < 1.8));
      }
    assert(trees.length < 260, String(trees.length));
    assert.deepEqual(
      out,
      plantWoods(props, g),
      "the same wood on every screen",
    );
  }
});
test("Los árboles se aclaran delante de quien se ve, y vuelven", () => {
  const [tree, away] = [
    { name: "arbol5", x: 10, z: 5, wood: 1 },
    { name: "arbol5", x: -10, z: 5, wood: 1 },
  ];
  const glade = new Glade([tree, away, { name: "arbol1", x: 10, z: 5 }]);
  const near = [{ x: 10, z: 4, k: 2 }];
  for (let n = 0; n < 20; n++) glade.step(near, 0.05);
  assert(tree.wood < 0.4 && away.wood === 1);
  for (let n = 0; n < 20; n++) glade.step([], 0.05);
  assert(tree.wood > 0.95);
});
test("Adentro no se ve de lejos, ni aunque la niebla esté abierta alrededor", () => {
  const trees = new Uint8Array(COLS * ROWS);
  const at = (x, z) => (z + ROWS / 2) * COLS + x + COLS / 2;
  trees[at(8, 0)] = trees[at(3, 0)] = 1;
  const seen = lift([[0, 0, 14]], undefined, trees);
  assert.equal(seen[at(8, 0)], 0);
  assert.equal(seen[at(9, 0)], 255);
  assert.equal(seen[at(3, 0)], 255);
});
test("Quien está en el monte no se ve hasta que está cerca o tira", () => {
  const place = [31, -1.5];
  /** What is known of somebody in the wood, a moment after. */
  const known = (away, shot = 0) => {
    const g = Game.battle(engine, setup(WOODS + 1, [1, 0, 0], [1, 0, 0]), 0),
      { w } = g,
      [me, foe] = [0, 1].map((team) =>
        g.all(team).find((i) => w[i] > 1 && w[i] <= 4),
      );
    g.act([[4, [me]]]);
    put(g, foe, ...place);
    put(g, me, place[0] - away, place[1]);
    // The camps and the caudillos see too: they stay out of this.
    for (const i of g.all())
      if (i !== me && i !== foe) put(g, i, w[i + 1] ? 36 : -36, 28);
    w[foe + 10] = shot;
    for (let n = 0; n < 4; n++) g.step();
    return g.known(foe);
  };
  assert.equal(known(SCREEN + 2.5), 0);
  assert.equal(known(SCREEN + 2.5, 1), 2);
  assert.equal(known(SCREEN - 1.5), 2);
  // From inside one does not see far either.
  const g = fields[1],
    [me] = g.all(0).filter((i) => g.w[i] === 3);
  assert.equal(g.w[me], 3);
  put(g, me, ...place);
  assert.equal(g.eyes().find((e) => e[0] === place[0])[2], SCREEN);
});
