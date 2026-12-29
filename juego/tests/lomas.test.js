import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game, battleground, maps, rulebook } from "../src/game.js";
import { HIGH, RISE, Relief, SIZE } from "../src/lomas.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const fields = maps.map((_, map) => {
  const game = new Game(engine, 0, battleground(rule, map), 1, 1);
  return { game, relief: new Relief((x, z) => game.height(x, z)) };
});

test("El campo nuevo tiene lomas y el de antes sigue llano", () => {
  for (const [map, { game }] of fields.entries()) {
    assert(game.hilly && game.foggy);
    const old = new Game(engine, 0, map);
    assert(!old.hilly);
    for (let x = -38; x < 39; x += 2)
      for (let z = -30; z < 31; z += 2) assert.equal(old.height(x, z), 0);
  }
});
test("Lo que se dibuja apoya donde dicen las reglas", () => {
  for (const { game, relief } of fields)
    for (let x = -38; x < 39; x += 0.73)
      for (let z = -30; z < 31; z += 0.77)
        assert(Math.abs(relief.at(x, z) - game.height(x, z)) < 0.05);
});
test("Cada punto de la pantalla cae en un solo lugar del suelo", () => {
  for (const { relief } of fields) {
    for (let x = -38; x < 39; x += 1.3) {
      // Going down the picture one never walks back: nothing hides anything.
      let last = -99;
      for (let z = -30; z < 31; z += 0.25) {
        const seen = z - relief.at(x, z) * RISE;
        assert(seen > last);
        last = seen;
        const [, back] = relief.under(x, seen);
        assert(Math.abs(back - z) < 0.02, `${x} ${z} ${back}`);
      }
    }
  }
});
test("La ladera del sol es la clara y el llano no cambia", () => {
  for (const { relief } of fields) {
    const texels = relief.texels();
    assert.equal(texels.length, SIZE[0] * SIZE[1] * 4);
    let bright = 0,
      dark = 0,
      high = 0;
    for (let i = 0; i < texels.length; i += 4) {
      const [h, light, dx, dz] = texels.subarray(i, i + 4);
      assert(Math.abs(light) < 1);
      if (dx > 0.1 && dz < 0) assert(light > 0);
      if (dx < -0.1 && dz > 0) assert(light < 0);
      if (!h && !dx && !dz) assert(Math.abs(light) === 0);
      bright += light > 0.2;
      dark += light < -0.2;
      high += h > HIGH;
    }
    assert(bright > 300 && dark > 300);
    // There is high ground to look for, but most of the field is level.
    const share = high / (SIZE[0] * SIZE[1]);
    assert(share > 0.05 && share < 0.3, String(share));
  }
});
test("Desde la loma se ve más lejos, y la pantalla abre lo mismo", () => {
  const g = Game.battle(
    engine,
    [battleground(rule, 1), 2, 0, 0, 0, 4, 0, 2, 0, 0, 0, 4, 0, 0].concat(
      new Array(10).fill(0),
    ),
    0,
  );
  const [i] = g.all(0).filter((i) => g.w[i] === 3);
  const far = () => g.eyes().find(([x]) => x === g.w[i + 2])[2];
  Object.assign(g.w, { [i + 2]: 0.5, [i + 3]: -25 });
  const low = far();
  Object.assign(g.w, { [i + 2]: 7, [i + 3]: 6 });
  assert(far() > low + 2 && far() <= low + 4);
});
