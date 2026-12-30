import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { pathfinder } from "../src/caminos.js";
import { showers, skyOf } from "../src/lluvia.js";
import { bogged, effects, mud, muddy, noted } from "../src/temporal.js";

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

test("El motivo queda junto al tiempo, esté donde esté", () => {
  const why = "<p>MOTIVO</p>";
  const put = (html) => noted(html, ["16:06", "9:44"], why);
  assert.equal(
    put('<div class="step road"><b>16:06</b></div><p>x</p>'),
    `<div class="step road"><b>16:06</b></div>${why}<p>x</p>`,
  );
  const row =
    '<div class="step road"><span>Viaje<small>Jinetes: 9:44.</small></span><b>16:06</b></div>';
  assert.equal(put(row + "<p>x</p>"), row + why + "<p>x</p>");
  // Never inside of a button.
  assert.equal(
    put(
      "<form><button>Uno</button><button>Mandar <small>16:06</small></button></form>",
    ),
    `<form><button>Uno</button>${why}<button>Mandar <small>16:06</small></button></form>`,
  );
  assert.equal(
    put("<p>Llega en 9:44.</p><i></i>"),
    `<p>Llega en 9:44.</p>${why}<i></i>`,
  );
  // Another time that only looks like it, a page without any, or no storm.
  assert.equal(put("<p>116:06 y 9:44:10</p>"), "<p>116:06 y 9:44:10</p>");
  assert.equal(noted("<p>16:06</p>", ["16:06"], ""), "<p>16:06</p>");
  assert.match(muddy(1.1, "Salta"), /10\u00a0% más por el temporal en Salta/);
  assert.equal(muddy(1, "Salta"), "");
});
