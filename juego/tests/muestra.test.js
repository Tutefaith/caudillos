import { test } from "node:test";
import assert from "node:assert/strict";
import { CROWD, MOST, Sample, share } from "../src/muestra.js";

const troop = (key, n) =>
  Array.from({ length: n }, (_, i) => ({ id: key + i, key, x: i, z: 0 }));

test("Una batalla chica muestra a todos y una grande, a uno de cada tantos", () => {
  assert.equal(share(CROWD), 1);
  assert.equal(share(CROWD + 1), 2);
  assert.equal(share(5000), MOST);
});
test("Las figuras van con los que quedan de cada tipo", () => {
  const s = new Sample(4);
  let men = [...troop("a", 40), ...troop("b", 3)];
  let seen = s.choose(men);
  assert.equal([...seen].filter((id) => id[0] === "a").length, 10);
  // Of a few there is always one.
  assert.equal([...seen].filter((id) => id[0] === "b").length, 1);
  while (men.length) {
    men = men.slice(1);
    seen = s.choose(men);
    for (const key of ["a", "b"]) {
      const left = men.filter((m) => m.key === key).length;
      assert.equal(
        [...seen].filter((id) => id[0] === key).length,
        Math.ceil(left / 4),
      );
    }
    assert.ok([...seen].every((id) => men.some((m) => m.id === id)));
  }
});
test("Nadie cambia de figura mientras no cae nadie, y al que cae lo releva el de al lado", () => {
  const s = new Sample(4),
    men = troop("a", 40),
    first = s.choose(men);
  assert.deepEqual(s.choose(men), first);
  const gone = [...first][3],
    at = men.find((m) => m.id === gone).x,
    next = s.choose(men.filter((m) => m.id !== gone)),
    relief = [...next].filter((id) => !first.has(id));
  assert.equal(relief.length, 1);
  assert.equal(Math.abs(men.find((m) => m.id === relief[0]).x - at), 1);
});
