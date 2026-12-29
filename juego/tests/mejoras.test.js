import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Game, rulebook } from "../src/game.js";
import { crafts, gear, tools } from "../src/mejoras.js";
import { FORGE } from "../src/plano.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const town = (levels, more = {}) => ({
  crafts: levels,
  id: 1,
  jobs: [],
  levels: Array.from({ length: FORGE + 1 }, () => 1),
  ...more,
});
const on = (draft = {}) => ({
  clockTag: (at) => `<time>${at}</time>`,
  draft,
  each: (fn) => [0, 1, 2, 3, 4].map(fn),
  pace: () => 1,
  priceTag: (_, price) => `[${price}]`,
  rule,
  short: () => "",
  span: (s) => `${s / 3600} h`,
  tile: () => "",
});

test("Las herramientas suman a lo suyo y las armas no", () => {
  const share = (r) => Math.round(tools(rule, town([3, 3, 1, 2, 3]), r) * 100);
  assert.deepEqual([0, 1, 2, 3, 4].map(share), [4, 8, 12, 12, 0]);
  assert.equal(tools(rule, {}, 0), 0);
});

test("La ventana muestra costo y tiempo solo de la mejora elegida", () => {
  const shut = crafts(on()).panel(town([0, 1, 0, 0, 3]));
  assert.equal(shut.match(/data-craft/g).length, 4); // picks are done
  assert.doesNotMatch(shut, /data-do/);
  assert.match(shut, /3 de 3/);
  const { order, panel } = crafts(on({ craft: 0 }));
  const html = panel(town([0, 0, 0, 0, 0]));
  assert.match(html, /Nivel 1: pega 3 % más fuerte/);
  assert.match(html, /\[0,150,200,150,0\]/);
  assert.match(html, /Mejorar <small>4 h/);
  assert.deepEqual(order(town([]))[0], { op: "mejorar", town: 1, what: 0 });
  // The next level asks for a better smithy.
  const small = panel(town([1, 0, 0, 0, 0]));
  assert.match(small, /herrería en nivel 4/);
  assert.doesNotMatch(small, /data-do/);
  const busy = panel(
    town([0, 0, 0, 0, 0], { jobs: [{ done: 9, kind: "mejora", what: 3 }] }),
  );
  assert.match(busy, /Mejorando las hachas y sierras/);
  assert.match(busy, /data-do="mejorar" disabled/);
  assert.doesNotMatch(shut + html + small + busy, /undefined|NaN|—/);
});

test("El parte dice con qué peleó cada uno, desde el lado de quien lee", () => {
  assert.equal(gear({}), "");
  const kits = [
    [2, 1],
    [0, 0],
  ];
  assert.match(gear({ kits, side: 0 }), /tu tropa: armas de nivel 2 y ropa/);
  assert.match(gear({ kits, side: 1 }), /tu tropa: sin mejoras/);
});

test("En la batalla el equipo llega a cada lado, y las viejas van sin nada", () => {
  const setup = new Array(39).fill(0);
  setup.splice(0, 7, 1, 2, 0, 0, 10, 0, 0);
  setup.splice(7, 7, 2, 0, 0, 10, 0, 0, 0);
  setup.splice(35, 4, 3, 2, 0, 1);
  const purse = ({ w }) => [w[4], w[5], w[16], w[17]];
  assert.deepEqual(purse(Game.battle(engine, setup, 0)), [3, 2, 0, 1]);
  assert.deepEqual(
    purse(Game.battle(engine, setup.slice(0, 24), 0)),
    [0, 0, 0, 0],
  );
});
