import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathfinder } from "../src/caminos.js";
import { Game } from "../src/game.js";
import { start, stock } from "../src/motor.js";
import { ledger } from "../src/poblacion.js";

const bytes = await readFile(
  new URL("../../reglas/engine.wasm", import.meta.url),
);
const village = (module) =>
  Game.village(module, {
    map: 0,
    civ: 1,
    hero: false,
    troops: [4, 0, 0],
    levels: Array(16).fill(1),
  });

test("El juego arranca donde el navegador no deja hacerlo de una vez", async (t) => {
  // What Chrome did for years in the page, with anything over 4 KB.
  t.mock.method(WebAssembly, "Instance", function () {
    throw new RangeError(
      "WebAssembly.Instance is disallowed on the main thread, if the buffer size is larger than 4KB. Use WebAssembly.instantiate.",
    );
  });
  const module = await WebAssembly.compile(bytes);
  assert.throws(() => village(module), RangeError);
  await stock(module);
  assert.ok(pathfinder(module));
  assert.ok(ledger(module));
  // One after another, as somebody who builds in a hurry.
  for (let n = 0; n < 12; n++) {
    assert.ok(village(module).w);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
});

test("Cada uno se lleva un motor que no comparte con nadie", async () => {
  const module = await stock(await WebAssembly.compile(bytes)),
    all = Array.from({ length: 8 }, () => start(module));
  assert.equal(new Set(all).size, 8);
  assert.equal(new Set(all.map((e) => e.memory ?? e)).size, 8);
});
