import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { pathfinder } from "../src/caminos.js";
import { showers, skyOf } from "../src/lluvia.js";
import { bogged, effects, mud } from "../src/temporal.js";

const module = new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
  rule = rulebook(module),
  ways = pathfinder(module);
const LUJAN = [113, 185],
  LEJOS = [133, 110];
const land = ([x, y]) => rule(13, x, y) % 32;

test("El barro frena más a lo más pesado, y nunca más de un cuarto", () => {
  const storm = { province: land(LUJAN) };
  for (const way of [ways(LUJAN, [118, 188]), ways(LUJAN, LEJOS)]) {
    const [chasqui, horse, foot, carts, guns] = [6, 4, 2, 0, 3.5].map((k) =>
      mud(rule, storm, [k], way),
    );
    assert.equal(chasqui, 1);
    assert.ok(1 < horse && horse < foot && foot < carts && carts < guns);
    assert.ok(guns <= 1.25);
    // An army goes as its slowest.
    assert.equal(mud(rule, storm, [4, 2, 3.5], way), guns);
    // Nothing without a storm, or with one that is somewhere else.
    assert.equal(mud(rule, undefined, [0], way), 1);
    assert.equal(mud(rule, { province: 12 }, [0], way), 1);
  }
});

test("Dice por qué tardan más, y solo si tardan más", () => {
  assert.equal(bogged(1, "Corrientes"), "");
  assert.match(bogged(1.2, "Corrientes"), /temporal en Corrientes.*20\u00a0%/);
  assert.match(effects(rule), /carretas hasta un 20\u00a0%/);
});

test("Con temporal llueve todo el tiempo en esa provincia", () => {
  for (let day = 0; day < 90; day += 0.7) {
    const sky = skyOf(rule, 23, day, false, true);
    assert.ok(sky.rain >= 0.6 && sky.wet > 0, `${day}`);
    const [, hard] = showers(rule, day, [], 23).find(([p]) => p === 23);
    assert.ok(hard >= 0.75);
  }
});
