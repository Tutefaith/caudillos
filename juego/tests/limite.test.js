import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { ranks, spareRanks } from "../src/limite.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const towns = [
  { id: 1, name: "Rincón" },
  { id: 2, name: "La Aguada" },
];
const board = (tropa) =>
  ranks({
    fmt: String,
    percent: (n) => `${Math.round(n * 100)} %`,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule: () => rule,
    safe: (s) => s,
    state: () => ({ towns, tropa }),
  });
const two = (used) => ({
  left: Math.max(0, 125 - used),
  most: 125,
  parts: [
    { n: 100, town: 2 },
    { n: 25, town: 1 },
  ],
  used,
});

test("With one town, or a server from before, nothing is told", () => {
  for (const tropa of [
    undefined,
    { left: null, most: null, parts: [{ n: 100, town: 1 }], used: 300 },
  ]) {
    assert.equal(board(tropa).panel(towns[0]), "");
    assert.equal(board(tropa).stop(), "");
    assert.equal(spareRanks({ tropa }), Infinity);
  }
});

test("It says what each town adds and how many there are", () => {
  const text = board(two(80)).panel(towns[0]);
  assert.ok(text.includes("80 de 125"));
  assert.ok(text.indexOf("La Aguada") < text.indexOf("Rincón, este pueblo"));
  assert.ok(text.includes("+100") && text.includes("+25"));
  assert.ok(text.includes("25 % de sus hombres"));
  assert.ok(!text.includes("límite de"));
  assert.equal(spareRanks({ tropa: two(80) }), 45);
});

test("It says why no more can be trained, and that nobody leaves", () => {
  assert.ok(board(two(125)).stop().includes("Llegaste al límite"));
  const over = board(two(160));
  assert.ok(over.stop().includes("35 soldados de más"));
  assert.ok(over.stop().includes("Nadie se va"));
  assert.ok(over.full() && !board(two(80)).full() && !board().full());
  assert.ok(over.panel(towns[0]).includes("licenciá"));
});

test("Whoever is about to found is told what it adds", () => {
  const huts = rule(350, rule(82, rule(287, 1), 1, 1), 1);
  assert.ok(huts > 0);
  const alone = {
    left: null,
    most: null,
    parts: [{ n: 100, town: 1 }],
    used: 40,
  };
  assert.ok(
    board(alone)
      .another(1)
      .includes(`hasta ${100 + huts}`),
  );
  assert.ok(
    board(two(40))
      .another(1)
      .includes(`hasta ${125 + huts}`),
  );
  assert.equal(board(undefined).another(1), "");
});
