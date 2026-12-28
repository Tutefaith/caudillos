import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const BUENOS_AIRES = 1,
  INLAND = 31;
const [cols, rows] = [rule(23, 0), rule(23, 1)];
const land = (x, y) => rule(13, x, y) % 32;
const at = (lon, lat) =>
  land(Math.floor((lon + 74.6) / 0.125), Math.floor((-14.2 - lat) / 0.11));

test("Buenos Aires llega por la costa hasta Bahía Blanca, y no más allá", () => {
  for (const [name, lon, lat] of [
    ["Tandil", -59.13, -37.32],
    ["Quequén", -58.75, -38.4],
    ["Tres Arroyos", -60.27, -38.37],
    ["Bahía Blanca", -62.27, -38.65],
  ])
    assert.equal(at(lon, lat), BUENOS_AIRES, name);
  for (const [name, lon, lat] of [
    ["Salinas Grandes", -63.1, -37.2],
    ["Guaminí", -62.4, -37.0],
    ["Río Colorado", -62.9, -39.7],
    ["Carmen de Patagones", -63.0, -40.7],
  ])
    assert.equal(at(lon, lat), INLAND, name);
});
test("En Buenos Aires entran más de trescientos pueblos con aire alrededor", () => {
  const [cx, cy] = [rule(22, 1, 0), rule(22, 1, 1)];
  const taken = new Set();
  const settle = (x, y) => {
    for (let n = 0; n < 9; n++)
      taken.add((y + Math.floor(n / 3) - 1) * cols + x + (n % 3) - 1);
  };
  settle(cx, cy);
  const free = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      // As uneven as when the game picks the places, but always the same.
      if (land(x, y) === BUENOS_AIRES && rule(24, x, y))
        free.push([
          Math.hypot(x - cx, y - cy) + ((x * 7919 + y * 104729) % 1000) / 83,
          x,
          y,
        ]);
  let towns = 0;
  for (const [, x, y] of free.sort((a, b) => a[0] - b[0]))
    if (!taken.has(y * cols + x)) {
      settle(x, y);
      towns++;
    }
  assert(towns > 300, `entran ${towns}`);
});
