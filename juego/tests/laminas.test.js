import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) =>
  JSON.parse(readFileSync(new URL(`../art/${file}`, import.meta.url)));
const { campo, size } = read("atlas.json"),
  { pueblo } = read("pueblo.json");

test("Ninguna pieza pisa a otra en su lámina", () => {
  const all = Object.entries({ ...campo, ...pueblo });
  assert.equal(
    all.length,
    Object.keys(campo).length + Object.keys(pueblo).length,
    "hay un nombre repetido entre el campo y los pueblos",
  );
  for (const [name, [layer, x, y, w, h]] of all) {
    assert(
      x >= 0 && y >= 0 && x + w <= size[0] && y + h <= size[1],
      `${name} se sale`,
    );
    for (const [other, [on, a, b, c, d]] of all)
      if (other !== name && on === layer)
        assert(
          x + w <= a || a + c <= x || y + h <= b || b + d <= y,
          `${name} pisa a ${other}`,
        );
  }
});
