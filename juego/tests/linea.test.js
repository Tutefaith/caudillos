// The line of the season: where the world is, what rules and what is left.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CAPITULOS, PROLOGO } from "../src/capitulos.js";
import { effect } from "../src/epoca.js";
import { rulebook } from "../src/game.js";
import { lasts, timeline } from "../src/linea.js";

const rule = rulebook(
  new WebAssembly.Module(readFileSync("../reglas/engine.wasm")),
);
const of = (id) => CAPITULOS.findIndex((c) => c.id === id);
const on = (day, pace = 1) => {
  const reign = rule(80, day);
  const begun = rule(71, day) + (reign === 2 ? 1 : 0);
  return timeline({ day, begun, pace, reign, rule });
};

test("The line goes from Mayo to Caseros and fills up with the season", () => {
  const start = on(0);
  assert.equal(start.marks.length, CAPITULOS.length - PROLOGO + 1);
  assert.deepEqual([start.today, start.marks[0].at], [0, 0]);
  assert.equal(start.marks.filter((m) => m.open).length, 1);
  assert.deepEqual(start.now, []);
  assert.equal(start.next, "3 días");
  const { years } = start;
  assert.deepEqual(
    years.map((y) => y.year),
    [1810, 1820, 1830, 1840, 1852],
  );
  // 1820 began just before the Portuguese invasion, and nothing overlaps.
  assert.ok(Math.abs(years[1].at * 90 - rule(72, of("portugueses"))) < 0.5);
  years.forEach((y, i) => i && assert.ok(y.at - years[i - 1].at > 0.1));
  const over = on(91);
  assert.equal(over.today, 1);
  assert.ok(over.over && over.marks.every((m) => m.open));
  assert.deepEqual([over.now, over.next, over.rest], [[], "", 0]);
});

test("What rules now says until when, also in the fast world", () => {
  const day = rule(72, of("exodo"));
  const [own, ...none] = on(day).now;
  assert.equal(own.text, effect(rule, of("exodo")));
  assert.equal(own.left, "2 días y 12 horas");
  assert.equal(none.length, 0);
  assert.equal(on(day, 2).now[0].left, "1 día y 6 horas");
  // The place of Rosas and the last days last until the end.
  const reign = on(rule(80, 0, 1)).now;
  assert.equal(reign.length, 1);
  assert.match(reign[0].text, /lugar de Rosas/);
  assert.equal(on(rule(80, 0, 1) + 3).now.length, 2);
  const caseros = on(rule(72, of("caseros")));
  assert.match(caseros.now.at(-1).text, /el triple de puntos/);
  assert.equal(caseros.now.at(-1).left, "3 días");
  assert.equal(caseros.next, "");
  assert.equal(CAPITULOS.filter((_, n) => lasts(rule, n)).length, 2);
});

test("Of what comes it only says when", () => {
  for (let day = 0; day < 90; day += 1.5) {
    const told = JSON.stringify(on(day));
    CAPITULOS.forEach((c, n) => {
      if (rule(72, n) <= day) return;
      assert.ok(!told.includes(c.titulo), c.id);
    });
    assert.doesNotMatch(told, /undefined|NaN|null/);
  }
});
