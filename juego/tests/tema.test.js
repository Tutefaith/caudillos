// The paper that each one chooses for the interface, or that of the system.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import {
  BARS,
  isNight,
  onWear,
  PAPERS,
  paperOf,
  wearChosen,
  wearKept,
} from "../src/tema.js";

const [AUTO, LIGHT, DARK] = PAPERS.keys();
const worn = new Set();
const bar = { setAttribute: (_, color) => (bar.color = color) };
globalThis.document = {
  documentElement: {
    toggleAttribute: (name, on) => (on ? worn.add(name) : worn.delete(name)),
  },
  querySelector: () => bar,
};
const system = { matches: false, listeners: [] };
system.addEventListener = (_, tell) => system.listeners.push(tell);
globalThis.matchMedia = () => system;
const turn = (dark) => {
  system.matches = dark;
  for (const tell of system.listeners) tell();
};
const keep = (kept) => {
  globalThis.localStorage = {
    getItem: (name) => kept.get(name) ?? null,
    setItem: (name, value) => kept.set(name, value),
  };
  return kept;
};
const wears = (dark) => {
  assert.equal(isNight(), dark);
  assert.equal(worn.has("data-noche"), dark);
  assert.equal(bar.color, BARS[Number(dark)]);
};

test("without choosing, the paper is that of the system, also when it changes", () => {
  keep(new Map());
  wearKept();
  assert.equal(paperOf(), AUTO);
  wears(false);
  let painted = 0;
  onWear(() => painted++);
  turn(true);
  wears(true);
  turn(true);
  turn(false);
  wears(false);
  assert.equal(painted, 2, "the map is drawn again only if the paper changes");
  assert.equal(system.listeners.length, 1);
});

test("what is chosen by hand wins, and is kept for the next time", () => {
  for (const [which, dark] of [
    [LIGHT, false],
    [DARK, true],
  ]) {
    const kept = keep(new Map());
    wearChosen(which);
    for (const at of [true, false]) {
      turn(at);
      wears(dark);
    }
    turn(!dark);
    wearKept();
    assert.equal(paperOf(), which);
    wears(dark);
    assert.equal(kept.size, 1);
  }
});

test("going back to automatic follows the system again", () => {
  keep(new Map());
  turn(true);
  wearChosen(LIGHT);
  wears(false);
  wearChosen(AUTO);
  wears(true);
  turn(false);
  wears(false);
});

test("a browser that keeps nothing also changes, and what is unknown is automatic", () => {
  const no = () => {
    throw new Error("no");
  };
  globalThis.localStorage = { getItem: no, setItem: no };
  wearChosen(DARK);
  wears(true);
  keep(new Map([["caudillos-papel", "violeta"]]));
  wearKept();
  assert.equal(paperOf(), AUTO);
  wears(false);
});

test("the page puts the same paper on before drawing anything", () => {
  const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const script = page.match(
    /<script>([\s\S]*?caudillos-papel[\s\S]*?)<\/script>/,
  );
  assert.ok(script, "it is inside the page, not in a file that comes later");
  assert.ok(script.index < page.indexOf("<body"));
  for (const kept of [null, "auto", "claro", "oscuro", "violeta"])
    for (const dark of [true, false]) {
      worn.clear();
      bar.color = BARS[0];
      system.matches = dark;
      keep(new Map(kept ? [["caudillos-papel", kept]] : []));
      const { document, localStorage, matchMedia } = globalThis;
      runInNewContext(script[1], { document, localStorage, matchMedia });
      const first = worn.has("data-noche"),
        color = bar.color;
      wearKept();
      assert.equal(first, isNight(), `${kept} ${dark}`);
      assert.equal(color, bar.color);
    }
});
