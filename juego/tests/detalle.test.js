import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// world.js needs a browser to load, so only this sum of it is read.
const code = readFileSync(new URL("../src/world.js", import.meta.url), "utf8"),
  [, body] = code.match(/export const needsDetail = ([\s\S]+?);\n/),
  on = (innerWidth, innerHeight, devicePixelRatio) =>
    new Function(
      "innerWidth",
      "innerHeight",
      "devicePixelRatio",
      `return ${body}`,
    )(innerWidth, innerHeight, devicePixelRatio);

test("Quien elige los gráficos completos los tiene en cualquier pantalla", () => {
  const phone = on(390, 844, 3),
    desk = on(1366, 768, 1);
  // By itself a phone loads the light pictures, and a desk the full ones.
  assert.equal(phone(0), false);
  assert.equal(desk(0), true);
  assert.equal(phone(0, true), true);
  // Asking for less is also respected.
  for (const saving of [1, 2]) {
    assert.equal(phone(saving, true), false);
    assert.equal(desk(saving, true), false);
  }
});
