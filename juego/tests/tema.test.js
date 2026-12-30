// The paper that each one chooses for the interface.
import assert from "node:assert/strict";
import test from "node:test";
import { isNight, onWear, wearChosen, wearKept } from "../src/tema.js";

const worn = new Set();
globalThis.document = {
  documentElement: {
    toggleAttribute: (name, on) => (on ? worn.add(name) : worn.delete(name)),
  },
};
const keep = (kept) => {
  globalThis.localStorage = {
    getItem: (name) => kept.get(name) ?? null,
    setItem: (name, value) => kept.set(name, value),
  };
  return kept;
};

test("without choosing, the paper is the light one", () => {
  keep(new Map());
  wearKept();
  assert.equal(isNight(), false);
  assert.equal(worn.has("data-noche"), false);
});

test("the dark one is kept for the next time, and so is going back", () => {
  const kept = keep(new Map());
  let painted = 0;
  onWear(() => painted++);
  for (const dark of [true, false, true]) {
    wearChosen(dark);
    assert.equal(isNight(), dark);
    assert.equal(worn.has("data-noche"), dark);
  }
  assert.equal(painted, 3, "the map is drawn again each time");
  worn.clear();
  assert.equal(kept.size, 1);
  wearKept();
  assert.equal(worn.has("data-noche"), true);
});

test("a browser that keeps nothing also changes", () => {
  globalThis.localStorage = {
    getItem() {
      throw new Error("no");
    },
    setItem() {
      throw new Error("no");
    },
  };
  wearChosen(false);
  wearKept();
  assert.equal(isNight(), false);
});
