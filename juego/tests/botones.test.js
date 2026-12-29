import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const src = new URL("../src/", import.meta.url);

test("Todo lo que lleva a un lugar del mapa es un botón que responde", () => {
  const board = readFileSync(new URL("mundo.js", src), "utf8");
  assert.match(board, /closest\("button, \[data-go\]"\)/);
  assert.match(board, /d\.post\b/);
  let found = 0;
  for (const file of readdirSync(src).filter((f) => f.endsWith(".js")))
    for (const [, tag] of readFileSync(new URL(file, src), "utf8").matchAll(
      /<(\w+)[^<>]*\sdata-post=/g,
    )) {
      found++;
      assert.equal(tag, "button", file);
    }
  assert(found >= 8, String(found));
});
