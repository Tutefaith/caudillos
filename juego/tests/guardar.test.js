import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game, battleground, random, rulebook } from "../src/game.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);

test("Una práctica se puede guardar aunque alguien caiga en marcha", () => {
  let fallen = 0;
  for (let n = 1; n <= 6; n++) {
    const chance = random(n * 31),
      game = new Game(engine, n % 5, battleground(rule, n % 4), (n + 1) % 5),
      { w } = game,
      [home, foe] = game.bases;
    const men = () => game.all(0).filter((i) => w[i] > 1 && w[i] <= 4);
    for (let q = 0; q < 14; q++) {
      const [x, z] = [w[home + 2] + 3 + (q % 5), w[home + 3] - 3 - (q % 3)];
      game.cmd(0, 2 + (q % 3), 0, x, z);
    }
    for (let t = 0; t < 2400 && !w[2]; t++) {
      if (t % 400 === 20 && men().length)
        game.act([
          [
            chance() < 0.6 ? 2 : 10,
            men(),
            0,
            0,
            w[foe + 2] - 4,
            w[foe + 3] + 4,
          ],
        ]);
      game.step();
      // The server takes a pace only from a soldier who is still there.
      for (let i = 32; i < w[0]; i += 24)
        if (!w[i]) {
          fallen++;
          assert(w[i + 23] >= 0);
        }
    }
  }
  assert(fallen > 0);
});
