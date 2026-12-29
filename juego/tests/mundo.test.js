import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game, rulebook } from "../src/game.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const sum = (list) => list.reduce((a, b) => a + b, 0);
// Field, then faction, skill, leader and troops of each side.
const setup = (mine, foes) => {
  const s = new Array(24).fill(0);
  s.splice(0, 7, 1, 3, 0, 1, ...mine);
  s.splice(7, 6, 0, 0, 0, ...foes);
  return s;
};

test("Las 36 ciudades están en tierra firme, cada una en su lugar", () => {
  const cells = new Set();
  for (let city = 1; city <= 36; city++) {
    const [x, y] = [rule(22, city, 0), rule(22, city, 1)];
    assert(rule(13, x, y) % 32 > 0, `ciudad ${city}`);
    assert.equal(rule(14, x, y), city);
    assert.equal(rule(24, x, y), 0);
    cells.add(x + "," + y);
  }
  assert.equal(cells.size, 36);
});
test("Hay lugar para miles de pueblos y no se funda en el Imperio", () => {
  let free = 0;
  for (let y = 0; y < rule(23, 1); y++)
    for (let x = 0; x < rule(23, 0); x++)
      if (rule(24, x, y)) {
        free++;
        assert(rule(13, x, y) % 32 < 24 || rule(13, x, y) % 32 > 26);
      }
  assert(free > 15000, String(free));
});
test("Cada nivel cuesta más, tarda más y rinde más", () => {
  for (let what = 0; what < 10; what++)
    for (let level = 2; level <= 10; level++) {
      const all = (l) => [0, 1, 2, 3, 4].map((r) => rule(1, what, l, r));
      assert(all(level).every((n, r) => n >= all(level - 1)[r]));
      assert(sum(all(level)) > sum(all(level - 1)));
      assert(rule(2, what, level, 1) > rule(2, what, level - 1, 1));
    }
  for (let level = 1; level <= 10; level++)
    assert(rule(3, 1, level, 0) > rule(3, 1, level - 1, 0));
});
test("Ninguna obra pide el recurso que da, y cuesta lo mismo en total", () => {
  const whole = { 1: 200, 2: 180, 3: 260, 4: 210, 10: 210 };
  Object.keys(whole).forEach((work, good) => {
    for (let level = 1; level <= 10; level++) {
      const price = [0, 1, 2, 3, 4].map((r) => rule(1, work, level, r));
      assert.equal(price[good], 0);
      // Each good is rounded to fives by itself.
      const usual = whole[work] * 1.58 ** (level - 1);
      assert(Math.abs(sum(price) - usual) <= 10, `${work} ${level}`);
    }
  });
});
test("Cada edificio pide dos o tres recursos, y cuesta lo mismo que antes", () => {
  // What each one cost in all when it asked for four or five.
  const whole = {
    5: 270,
    6: 220,
    7: 470,
    8: 380,
    9: 380,
    11: 290,
    12: 370,
    13: 400,
    14: 670,
    20: 340,
    21: 310,
    shop: 360,
  };
  for (const [work, total] of Object.entries(whole))
    for (let level = 1; level <= 10; level++) {
      const price = [0, 1, 2, 3, 4].map((r) =>
        work === "shop" ? rule(301, 0, level, r) : rule(1, work, level, r),
      );
      const goods = price.filter((n) => n).length;
      assert(goods === 2 || goods === 3, `${work} ${level}`);
      const usual = total * 1.58 ** (level - 1);
      assert(Math.abs(sum(price) - usual) <= 10, `${work} ${level}`);
      // It fits in the largest storehouse.
      assert(Math.max(...price) <= rule(4, 10));
    }
  // Only the comandancia takes some of almost everything.
  const home = [0, 1, 2, 3, 4].map((r) => rule(1, 0, 1, r));
  assert.deepEqual(home, [110, 140, 80, 130, 0]);
});
test("Una batalla dirigida empieza con la tropa enviada y termina", () => {
  const g = Game.battle(engine, setup([20, 4, 0], [6, 2, 0]), 0);
  const count = (team) => [2, 3, 4].map((k) => g.cmd(12, k, team));
  assert.deepEqual(count(0), [20, 4, 1]);
  assert.deepEqual(count(1), [6, 2, 0]);
  g.act([[9]]); // the lieutenant takes over
  for (let t = 0; t < 11 * 60 * 20 && !g.w[2]; t++) g.step();
  assert.equal(g.w[2], 1);
});
test("A igual costo cada tropa le gana a la que le toca, con gente y sin ella", () => {
  const { memory, reckon } = new WebAssembly.Instance(engine).exports;
  const ptr = memory.grow(2) * 65536;
  const aux = new Float64Array(memory.buffer, ptr, 9600);
  const cost = (k) => [0, 1, 2, 3, 4].reduce((n, r) => n + rule(8, k, r, 2), 0);
  for (const [k, prey] of [
    [2, 4],
    [4, 3],
    [3, 2],
  ]) {
    let [field, paper, all] = [0, 0, 0];
    for (const goods of [2100, 4200, 6300])
      for (let map = 0; map < 4; map++)
        for (const first of [true, false]) {
          const army = (kind) =>
            [2, 3, 4].map((n) =>
              n === kind ? Math.round(goods / cost(n)) : 0,
            );
          const s = new Array(24).fill(0);
          s.splice(0, 7, map, 2, 0, 0, ...army(first ? k : prey));
          s.splice(7, 6, 2, 0, 0, ...army(first ? prey : k));
          const g = Game.battle(engine, s, 0);
          for (let t = 0; t < 9700 && !g.w[2]; t++) g.advance(0.05);
          field += (g.w[2] === 1) === first;
          aux.set(s, 9001);
          reckon(ptr, 9600, 0.5, 0.5, 0.5);
          paper += (aux[9025] === 1) === first;
          all++;
        }
    // Riflemen crowd at the bridges of the first field, and lose some there.
    assert(field / all > 0.7, `${k} en el campo: ${field} de ${all}`);
    assert.equal(paper, all, `${k} sin nadie`);
  }
});
test("Sin nadie presente gana casi siempre el más fuerte, con algo de suerte", () => {
  const { memory, reckon } = new WebAssembly.Instance(engine).exports;
  const ptr = memory.grow(2) * 65536;
  const aux = new Float64Array(memory.buffer, ptr, 9600);
  const wins = (mine, foes) => {
    let won = 0;
    for (let n = 0; n < 400; n++) {
      aux.set(setup(mine, foes), 9001);
      const r = (k) => ((n * k) % 400) / 400;
      reckon(ptr, aux.length, r(1), r(37), r(151));
      won += aux[9025] === 1;
      for (let k = 0; k < 3; k++) {
        assert(aux[9026 + k] <= mine[k]);
        assert(aux[9030 + k] <= foes[k]);
      }
    }
    return won / 400;
  };
  assert(wins([50, 0, 0], [5, 0, 0]) > 0.99);
  assert(wins([5, 0, 0], [50, 0, 0]) < 0.01);
  const even = wins([20, 0, 0], [22, 0, 0]);
  assert(even > 0.05 && even < 0.95, String(even));
});
test("Un malón castiga al pueblo descuidado y respeta al que tiene tropa", () => {
  const { memory, reckon } = new WebAssembly.Instance(engine).exports;
  const ptr = memory.grow(2) * 65536;
  const aux = new Float64Array(memory.buffer, ptr, 9600);
  const lost = (size, defence, tower) => {
    let n = 0;
    for (let i = 0; i < 400; i++) {
      const u = (k) => ((i * k) % 400) / 400;
      const raid = [2, 3, 4].map((k) => rule(32, size, k, 1, u(7)));
      aux.fill(0);
      aux.set([1, 4, 0, 0, ...raid, 0, 0, 1, ...defence, 1], 9001);
      aux[9001 + 22] = tower;
      n += reckon(ptr, 9600, u(13), u(29), u(37));
    }
    return n / 400;
  };
  assert(lost(30, [6, 2, 0], 0) > 0.8);
  assert(lost(30, [12, 6, 0], 1) < 0.2);
  assert(lost(75, [30, 25, 10], 6) < 0.1);
});
test("Los malones salen de tierra sin caudillos y los contrabandistas acampan cerca", () => {
  const cols = rule(23, 0);
  for (let city = 1; city < 24; city++) {
    const [x, y] = [rule(22, city, 0), rule(22, city, 1)];
    const from = rule(41, x, y);
    if (from >= 0)
      assert(rule(13, from % cols, Math.floor(from / cols)) % 32 >= 30);
    const camp = rule(42, x, y, 3, 6, 0.5);
    const [cx, cy] = [camp % cols, Math.floor(camp / cols)];
    assert(rule(24, cx, cy), `ciudad ${city}`);
    const far = Math.hypot(cx - x, cy - y);
    assert(far >= 3 && far <= 6);
  }
});
